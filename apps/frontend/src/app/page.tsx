'use client';

import React, { useState } from 'react';
import Dashboard from '../components/Dashboard';

/**
 * Main Application Page
 * 
 * Integrates the manifest-driven Dashboard component with user role selection
 * and debug mode controls for demonstration purposes.
 */

export default function HomePage() {
    const [userRole, setUserRole] = useState<'admin' | 'manager' | 'user' | 'guest'>('user');
    const [debugMode, setDebugMode] = useState(false);
    const [showControls, setShowControls] = useState(false);

    return (
        <div className="min-h-screen bg-gray-50">
            {/* Development Controls */}
            <div className="fixed top-4 right-4 z-50">
                <button
                    onClick={() => setShowControls(!showControls)}
                    className="bg-blue-600 text-white px-4 py-2 rounded-lg shadow-lg hover:bg-blue-700 transition-colors"
                >
                    {showControls ? 'Hide' : 'Show'} Controls
                </button>
            </div>

            {showControls && (
                <div className="fixed top-16 right-4 z-50 bg-white p-4 rounded-lg shadow-lg border">
                    <h3 className="font-semibold mb-3 text-gray-800">Development Controls</h3>
                    
                    <div className="space-y-3">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                User Role
                            </label>
                            <select
                                value={userRole}
                                onChange={(e) => setUserRole(e.target.value as any)}
                                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                            >
                                <option value="admin">Admin</option>
                                <option value="manager">Manager</option>
                                <option value="user">User</option>
                                <option value="guest">Guest</option>
                            </select>
                        </div>

                        <div>
                            <label className="flex items-center">
                                <input
                                    type="checkbox"
                                    checked={debugMode}
                                    onChange={(e) => setDebugMode(e.target.checked)}
                                    className="mr-2"
                                />
                                <span className="text-sm text-gray-700">Debug Mode</span>
                            </label>
                        </div>

                        <div className="text-xs text-gray-500">
                            <p>Current Role: <span className="font-semibold">{userRole}</span></p>
                            <p>Debug Mode: <span className="font-semibold">{debugMode ? 'ON' : 'OFF'}</span></p>
                        </div>
                    </div>
                </div>
            )}

            {/* Main Dashboard */}
            <Dashboard
                userId="demo-user-1"
                userRole={userRole}
                tenantId="demo-tenant-1"
                debugMode={debugMode}
                layout="default"
            />
        </div>
    );
}
