import React, { useState, useEffect, useRef } from 'react';
import { cacheManager } from '../../lib/cache/ManifestCache';

/**
 * Advanced Manifest Debugger Component
 *
 * Provides real-time debugging, performance monitoring, and component inspection
 * for manifest-driven dashboards.
 */

export interface DebugInfo {
    componentId: string;
    componentType: string;
    renderTime: number;
    props: any;
    context: any;
    permissions: string[];
    conditions: any[];
    cacheHit: boolean;
    timestamp: number;
}

export interface PerformanceMetrics {
    totalComponents: number;
    averageRenderTime: number;
    cacheHitRate: number;
    memoryUsage: number;
    renderCount: number;
}

export interface ManifestDebuggerProps {
    isOpen: boolean;
    onClose: () => void;
    debugInfo: DebugInfo[];
    performanceMetrics: PerformanceMetrics;
    onClearLogs?: () => void;
    onExportLogs?: (logs: DebugInfo[]) => void;
}

const ManifestDebugger: React.FC<ManifestDebuggerProps> = ({
    isOpen,
    onClose,
    debugInfo,
    performanceMetrics,
    onClearLogs,
    onExportLogs
}) => {
    const [activeTab, setActiveTab] = useState<'components' | 'performance' | 'cache' | 'settings'>('components');
    const [filterType, setFilterType] = useState<string>('all');
    const [searchTerm, setSearchTerm] = useState('');
    const [autoScroll, setAutoScroll] = useState(true);
    const logsEndRef = useRef<HTMLDivElement>(null);

    // Auto-scroll to bottom when new logs arrive
    useEffect(() => {
        if (autoScroll && logsEndRef.current) {
            logsEndRef.current.scrollIntoView({ behavior: 'smooth' });
        }
    }, [debugInfo, autoScroll]);

    // Filter debug info based on search and type
    const filteredDebugInfo = debugInfo.filter(info => {
        const matchesSearch = info.componentId.toLowerCase().includes(searchTerm.toLowerCase()) ||
            info.componentType.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesType = filterType === 'all' || info.componentType === filterType;
        return matchesSearch && matchesType;
    });

    // Get unique component types for filter
    const componentTypes = Array.from(new Set(debugInfo.map(info => info.componentType)));

    // Format timestamp
    const formatTimestamp = (timestamp: number) => {
        return new Date(timestamp).toLocaleTimeString();
    };

    // Get performance color based on render time
    const getPerformanceColor = (renderTime: number) => {
        if (renderTime < 10) return 'text-green-600';
        if (renderTime < 50) return 'text-yellow-600';
        return 'text-red-600';
    };

    // Export logs as JSON
    const handleExportLogs = () => {
        const exportData = {
            timestamp: new Date().toISOString(),
            debugInfo: filteredDebugInfo,
            performanceMetrics,
            cacheStats: cacheManager.getAllStats()
        };

        const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `manifest-debug-${new Date().toISOString().split('T')[0]}.json`;
        a.click();
        URL.revokeObjectURL(url);
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-6xl h-5/6 flex flex-col">
                {/* Header */}
                <div className="flex items-center justify-between p-4 border-b">
                    <div className="flex items-center space-x-4">
                        <h2 className="text-xl font-semibold text-gray-800">🔍 Manifest Debugger</h2>
                        <div className="flex space-x-2">
                            <button
                                onClick={() => setActiveTab('components')}
                                className={`px-3 py-1 rounded-md text-sm font-medium ${activeTab === 'components' ? 'bg-blue-100 text-blue-700' : 'text-gray-600 hover:bg-gray-100'
                                    }`}
                            >
                                Components
                            </button>
                            <button
                                onClick={() => setActiveTab('performance')}
                                className={`px-3 py-1 rounded-md text-sm font-medium ${activeTab === 'performance' ? 'bg-blue-100 text-blue-700' : 'text-gray-600 hover:bg-gray-100'
                                    }`}
                            >
                                Performance
                            </button>
                            <button
                                onClick={() => setActiveTab('cache')}
                                className={`px-3 py-1 rounded-md text-sm font-medium ${activeTab === 'cache' ? 'bg-blue-100 text-blue-700' : 'text-gray-600 hover:bg-gray-100'
                                    }`}
                            >
                                Cache
                            </button>
                            <button
                                onClick={() => setActiveTab('settings')}
                                className={`px-3 py-1 rounded-md text-sm font-medium ${activeTab === 'settings' ? 'bg-blue-100 text-blue-700' : 'text-gray-600 hover:bg-gray-100'
                                    }`}
                            >
                                Settings
                            </button>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="text-gray-400 hover:text-gray-600"
                    >
                        ✕
                    </button>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-hidden">
                    {activeTab === 'components' && (
                        <div className="h-full flex flex-col">
                            {/* Filters */}
                            <div className="p-4 border-b bg-gray-50">
                                <div className="flex items-center space-x-4">
                                    <div className="flex-1">
                                        <input
                                            type="text"
                                            placeholder="Search components..."
                                            value={searchTerm}
                                            onChange={(e) => setSearchTerm(e.target.value)}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        />
                                    </div>
                                    <select
                                        value={filterType}
                                        onChange={(e) => setFilterType(e.target.value)}
                                        className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    >
                                        <option value="all">All Types</option>
                                        {componentTypes.map(type => (
                                            <option key={type} value={type}>{type}</option>
                                        ))}
                                    </select>
                                    <button
                                        onClick={onClearLogs}
                                        className="px-4 py-2 bg-red-500 text-white rounded-md hover:bg-red-600"
                                    >
                                        Clear Logs
                                    </button>
                                    <button
                                        onClick={handleExportLogs}
                                        className="px-4 py-2 bg-green-500 text-white rounded-md hover:bg-green-600"
                                    >
                                        Export
                                    </button>
                                </div>
                            </div>

                            {/* Logs */}
                            <div className="flex-1 overflow-y-auto p-4">
                                <div className="space-y-4">
                                    {filteredDebugInfo.map((info, index) => (
                                        <div key={index} className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50">
                                            <div className="flex items-center justify-between mb-2">
                                                <div className="flex items-center space-x-2">
                                                    <span className="font-semibold text-gray-800">{info.componentId}</span>
                                                    <span className="px-2 py-1 bg-blue-100 text-blue-700 text-xs rounded">
                                                        {info.componentType}
                                                    </span>
                                                    <span className={`text-sm ${getPerformanceColor(info.renderTime)}`}>
                                                        {info.renderTime.toFixed(2)}ms
                                                    </span>
                                                </div>
                                                <span className="text-sm text-gray-500">
                                                    {formatTimestamp(info.timestamp)}
                                                </span>
                                            </div>

                                            <div className="grid grid-cols-2 gap-4 text-sm">
                                                <div>
                                                    <h4 className="font-medium text-gray-700 mb-1">Permissions</h4>
                                                    <div className="flex flex-wrap gap-1">
                                                        {info.permissions.map(perm => (
                                                            <span key={perm} className="px-2 py-1 bg-green-100 text-green-700 text-xs rounded">
                                                                {perm}
                                                            </span>
                                                        ))}
                                                    </div>
                                                </div>

                                                <div>
                                                    <h4 className="font-medium text-gray-700 mb-1">Cache</h4>
                                                    <span className={`px-2 py-1 text-xs rounded ${info.cacheHit ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                                                        }`}>
                                                        {info.cacheHit ? 'HIT' : 'MISS'}
                                                    </span>
                                                </div>
                                            </div>

                                            {info.conditions && info.conditions.length > 0 && (
                                                <div className="mt-2">
                                                    <h4 className="font-medium text-gray-700 mb-1">Conditions</h4>
                                                    <div className="text-xs text-gray-600">
                                                        {JSON.stringify(info.conditions, null, 2)}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                    <div ref={logsEndRef} />
                                </div>
                            </div>
                        </div>
                    )}

                    {activeTab === 'performance' && (
                        <div className="p-6">
                            <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
                                <div className="bg-blue-50 p-4 rounded-lg">
                                    <h3 className="text-lg font-semibold text-blue-800">Total Components</h3>
                                    <p className="text-3xl font-bold text-blue-600">{performanceMetrics.totalComponents}</p>
                                </div>

                                <div className="bg-green-50 p-4 rounded-lg">
                                    <h3 className="text-lg font-semibold text-green-800">Avg Render Time</h3>
                                    <p className="text-3xl font-bold text-green-600">{performanceMetrics.averageRenderTime.toFixed(2)}ms</p>
                                </div>

                                <div className="bg-yellow-50 p-4 rounded-lg">
                                    <h3 className="text-lg font-semibold text-yellow-800">Cache Hit Rate</h3>
                                    <p className="text-3xl font-bold text-yellow-600">{performanceMetrics.cacheHitRate.toFixed(1)}%</p>
                                </div>

                                <div className="bg-purple-50 p-4 rounded-lg">
                                    <h3 className="text-lg font-semibold text-purple-800">Render Count</h3>
                                    <p className="text-3xl font-bold text-purple-600">{performanceMetrics.renderCount}</p>
                                </div>
                            </div>

                            <div className="mt-8">
                                <h3 className="text-lg font-semibold text-gray-800 mb-4">Performance Timeline</h3>
                                <div className="bg-gray-50 p-4 rounded-lg">
                                    <div className="space-y-2">
                                        {debugInfo.slice(-10).reverse().map((info, index) => (
                                            <div key={index} className="flex items-center space-x-4">
                                                <span className="text-sm text-gray-500 w-20">{formatTimestamp(info.timestamp)}</span>
                                                <span className="text-sm font-medium">{info.componentId}</span>
                                                <span className={`text-sm ${getPerformanceColor(info.renderTime)}`}>
                                                    {info.renderTime.toFixed(2)}ms
                                                </span>
                                                <div className="flex-1 bg-gray-200 rounded-full h-2">
                                                    <div
                                                        className={`h-2 rounded-full ${info.renderTime < 10 ? 'bg-green-500' :
                                                                info.renderTime < 50 ? 'bg-yellow-500' : 'bg-red-500'
                                                            }`}
                                                        style={{ width: `${Math.min(info.renderTime / 2, 100)}%` }}
                                                    />
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {activeTab === 'cache' && (
                        <div className="p-6">
                            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                                {Object.entries(cacheManager.getAllStats()).map(([name, stats]) => (
                                    <div key={name} className="bg-white border border-gray-200 rounded-lg p-4">
                                        <h3 className="text-lg font-semibold text-gray-800 mb-4 capitalize">{name} Cache</h3>
                                        <div className="space-y-3">
                                            <div className="flex justify-between">
                                                <span className="text-gray-600">Hit Rate</span>
                                                <span className="font-semibold">{stats.hitRate.toFixed(1)}%</span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-gray-600">Hits</span>
                                                <span className="font-semibold text-green-600">{stats.hits}</span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-gray-600">Misses</span>
                                                <span className="font-semibold text-red-600">{stats.misses}</span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-gray-600">Size</span>
                                                <span className="font-semibold">{stats.size} / {stats.maxSize}</span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-gray-600">Avg Access Time</span>
                                                <span className="font-semibold">{stats.averageAccessTime.toFixed(2)}ms</span>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <div className="mt-6">
                                <div className="flex space-x-4">
                                    <button
                                        onClick={() => cacheManager.clearAll()}
                                        className="px-4 py-2 bg-red-500 text-white rounded-md hover:bg-red-600"
                                    >
                                        Clear All Caches
                                    </button>
                                    <button
                                        onClick={() => {
                                            const combinedStats = cacheManager.getCombinedStats();
                                            console.log('Combined Cache Stats:', combinedStats);
                                        }}
                                        className="px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600"
                                    >
                                        Log Combined Stats
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    {activeTab === 'settings' && (
                        <div className="p-6">
                            <div className="space-y-6">
                                <div>
                                    <h3 className="text-lg font-semibold text-gray-800 mb-4">Debug Settings</h3>
                                    <div className="space-y-4">
                                        <label className="flex items-center">
                                            <input
                                                type="checkbox"
                                                checked={autoScroll}
                                                onChange={(e) => setAutoScroll(e.target.checked)}
                                                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                            />
                                            <span className="ml-2 text-gray-700">Auto-scroll to latest logs</span>
                                        </label>
                                    </div>
                                </div>

                                <div>
                                    <h3 className="text-lg font-semibold text-gray-800 mb-4">Export Options</h3>
                                    <div className="space-y-2">
                                        <button
                                            onClick={handleExportLogs}
                                            className="w-full px-4 py-2 bg-green-500 text-white rounded-md hover:bg-green-600"
                                        >
                                            Export Debug Logs (JSON)
                                        </button>
                                        <button
                                            onClick={() => {
                                                const csv = [
                                                    'Component ID,Type,Render Time,Permissions,Cache Hit,Timestamp',
                                                    ...debugInfo.map(info =>
                                                        `"${info.componentId}","${info.componentType}",${info.renderTime},"${info.permissions.join(',')}","${info.cacheHit}",${formatTimestamp(info.timestamp)}`
                                                    )
                                                ].join('\n');

                                                const blob = new Blob([csv], { type: 'text/csv' });
                                                const url = URL.createObjectURL(blob);
                                                const a = document.createElement('a');
                                                a.href = url;
                                                a.download = `manifest-debug-${new Date().toISOString().split('T')[0]}.csv`;
                                                a.click();
                                                URL.revokeObjectURL(url);
                                            }}
                                            className="w-full px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600"
                                        >
                                            Export Debug Logs (CSV)
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default ManifestDebugger;
