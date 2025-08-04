'use client';

import React, { useState, useEffect } from 'react';
import { performanceMonitor } from '../../lib/performance/PerformanceMonitor';
import { manifestCache, apiCache, componentCache, dataCache } from '../../lib/cache/AdvancedCache';

interface PerformanceDashboardProps {
  className?: string;
}

export const PerformanceDashboard: React.FC<PerformanceDashboardProps> = ({ className = '' }) => {
  const [metrics, setMetrics] = useState(performanceMonitor.getMetrics());
  const [cacheStats, setCacheStats] = useState({
    manifest: manifestCache.getStats(),
    api: apiCache.getStats(),
    component: componentCache.getStats(),
    data: dataCache.getStats(),
  });
  const [targets, setTargets] = useState(performanceMonitor.checkPerformanceTargets());
  const [isExpanded, setIsExpanded] = useState(false);

  useEffect((): (() => void) => {
    const _unsubscribe = performanceMonitor.subscribe((newMetrics): void => {
      setMetrics(newMetrics);
      setTargets(performanceMonitor.checkPerformanceTargets());
    });

    // Update cache stats every 5 seconds
    const _cacheInterval = setInterval((): void => {
      setCacheStats({
        manifest: manifestCache.getStats(),
        api: apiCache.getStats(),
        component: componentCache.getStats(),
        data: dataCache.getStats(),
      });
    }, 5000);

    return (): void => {
      unsubscribe();
      clearInterval(cacheInterval);
    };
  }, []);

  const _formatTime = (ms: number): string => `${ms.toFixed(1)}ms`;
  const _formatSize = (bytes: number): string => `${(bytes / 1024 / 1024).toFixed(2)}MB`;
  const _formatPercentage = (value: number): string => `${(value * 100).toFixed(1)}%`;

  const _getStatusColor = (value: number, target: number, isLowerBetter = true) => {
    const ratio = value / target;
    if (isLowerBetter) {
      return ratio <= 1 ? 'text-green-600' : ratio <= 1.5 ? 'text-yellow-600' : 'text-red-600';
    } else {
      return ratio >= 1 ? 'text-green-600' : ratio >= 0.5 ? 'text-yellow-600' : 'text-red-600';
    }
  };

  const _getTargetStatus = (met: boolean): '✅' | '❌' => (met ? '✅' : '❌');

  return (
    <div className={`bg-white border border-gray-200 rounded-lg shadow-sm ${className}`}>
      {/* Header */}
      <div className='px-4 py-3 border-b border-gray-200'>
        <div className='flex items-center justify-between'>
          <div className='flex items-center space-x-2'>
            <div className='w-3 h-3 bg-green-500 rounded-full animate-pulse'></div>
            <h3 className='text-sm font-medium text-gray-900'>Performance Monitor</h3>
          </div>
          <button
            onClick={(): void => setIsExpanded(!isExpanded)}
            className='text-gray-400 hover:text-gray-600'
          >
            {isExpanded ? '−' : '+'}
          </button>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className='p-4'>
        <div className='grid grid-cols-2 md:grid-cols-4 gap-4 mb-4'>
          {/* Manifest Load Time */}
          <div className='bg-gray-50 p-3 rounded-lg'>
            <div className='text-xs text-gray-500 mb-1'>Manifest Load</div>
            <div
              className={`text-lg font-semibold ${getStatusColor(metrics.manifestLoadTime, 100)}`}
            >
              {formatTime(metrics.manifestLoadTime)}
            </div>
            <div className='text-xs text-gray-400'>
              Target: 100ms {getTargetStatus(targets.manifestLoadTime)}
            </div>
          </div>

          {/* API Response Time */}
          <div className='bg-gray-50 p-3 rounded-lg'>
            <div className='text-xs text-gray-500 mb-1'>API Response</div>
            <div
              className={`text-lg font-semibold ${getStatusColor(metrics.apiResponseTime, 500)}`}
            >
              {formatTime(metrics.apiResponseTime)}
            </div>
            <div className='text-xs text-gray-400'>
              Target: 500ms {getTargetStatus(targets.apiResponseTime)}
            </div>
          </div>

          {/* Render Time */}
          <div className='bg-gray-50 p-3 rounded-lg'>
            <div className='text-xs text-gray-500 mb-1'>Render Time</div>
            <div className={`text-lg font-semibold ${getStatusColor(metrics.renderTime, 50)}`}>
              {formatTime(metrics.renderTime)}
            </div>
            <div className='text-xs text-gray-400'>
              Target: 50ms {getTargetStatus(targets.renderTime)}
            </div>
          </div>

          {/* Memory Usage */}
          <div className='bg-gray-50 p-3 rounded-lg'>
            <div className='text-xs text-gray-500 mb-1'>Memory</div>
            <div className={`text-lg font-semibold ${getStatusColor(metrics.memoryUsage, 100)}`}>
              {formatSize(metrics.memoryUsage * 1024 * 1024)}
            </div>
            <div className='text-xs text-gray-400'>Target: 100MB</div>
          </div>
        </div>

        {/* Cache Performance */}
        <div className='mb-4'>
          <h4 className='text-sm font-medium text-gray-900 mb-3'>Cache Performance</h4>
          <div className='grid grid-cols-2 md:grid-cols-4 gap-3'>
            {Object.entries(cacheStats).map(
              ([name, stats]): React.JSX.Element => (
                <div key={name} className='bg-blue-50 p-3 rounded-lg'>
                  <div className='text-xs text-blue-600 mb-1 capitalize'>{name} Cache</div>
                  <div className='text-sm font-semibold text-blue-900'>
                    {formatPercentage(stats.hitRate)}
                  </div>
                  <div className='text-xs text-blue-600'>
                    {stats.hits} hits / {stats.misses} misses
                  </div>
                </div>
              )
            )}
          </div>
        </div>

        {/* Expanded View */}
        {isExpanded && (
          <div className='space-y-4'>
            {/* Error Rate */}
            <div className='bg-red-50 p-3 rounded-lg'>
              <div className='text-xs text-red-600 mb-1'>Error Rate</div>
              <div
                className={`text-lg font-semibold ${getStatusColor(metrics.errorRate, 0.01, false)}`}
              >
                {formatPercentage(metrics.errorRate)}
              </div>
              <div className='text-xs text-red-600'>
                Target: 1% {getTargetStatus(targets.errorRate)}
              </div>
            </div>

            {/* Bundle Size */}
            <div className='bg-purple-50 p-3 rounded-lg'>
              <div className='text-xs text-purple-600 mb-1'>Bundle Size</div>
              <div className={`text-lg font-semibold ${getStatusColor(metrics.bundleSize, 2000)}`}>
                {formatSize(metrics.bundleSize * 1024)}
              </div>
              <div className='text-xs text-purple-600'>Target: 2MB gzipped</div>
            </div>

            {/* Cache Details */}
            <div>
              <h5 className='text-sm font-medium text-gray-900 mb-2'>Cache Details</h5>
              <div className='space-y-2'>
                {Object.entries(cacheStats).map(
                  ([name, stats]): React.JSX.Element => (
                    <div key={name} className='flex justify-between text-sm'>
                      <span className='text-gray-600 capitalize'>{name} Cache:</span>
                      <span className='text-gray-900'>
                        {stats.itemCount} items, {formatSize(stats.totalSize)}
                      </span>
                    </div>
                  )
                )}
              </div>
            </div>

            {/* Performance Summary */}
            <div>
              <h5 className='text-sm font-medium text-gray-900 mb-2'>Performance Summary</h5>
              <div className='grid grid-cols-2 gap-2 text-sm'>
                <div className='flex justify-between'>
                  <span className='text-gray-600'>Total Events:</span>
                  <span className='text-gray-900'>
                    {performanceMonitor.getSummary().totalEvents}
                  </span>
                </div>
                <div className='flex justify-between'>
                  <span className='text-gray-600'>Cache Hit Rate:</span>
                  <span className='text-gray-900'>{formatPercentage(metrics.cacheHitRate)}</span>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className='flex space-x-2'>
              <button
                onClick={(): void => {
                  manifestCache.optimize();
                  apiCache.optimize();
                  componentCache.optimize();
                  dataCache.optimize();
                }}
                className='px-3 py-1 text-xs bg-blue-600 text-white rounded hover:bg-blue-700'
              >
                Optimize Caches
              </button>
              <button
                onClick={(): void => {
                  const _data = performanceMonitor.exportData();
                  const _blob = new Blob([JSON.stringify(data, null, 2)], {
                    type: 'application/json',
                  });
                  const _url = URL.createObjectURL(blob);
                  const _a = document.createElement('_a');
                  a.href = url;
                  a.download = `performance-data-${Date.now()}.json`;
                  a.click();
                  URL.revokeObjectURL(url);
                }}
                className='px-3 py-1 text-xs bg-green-600 text-white rounded hover:bg-green-700'
              >
                Export Data
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
