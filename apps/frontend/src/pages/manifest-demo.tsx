import React, { useState } from 'react';
import ManifestRenderer, {
  ManifestComponent,
  ManifestContext,
} from '../components/ManifestRenderer';
import DashboardLayout from '../components/DashboardLayout';

/**
 * Manifest Demo Page
 *
 * Demonstrates the manifest-driven UI components with various configurations
 * and user contexts. Shows permission-aware rendering and responsive layouts.
 */

const ManifestDemo: React.FC = () => {
  const [currentUserRole, setCurrentUserRole] = useState<'admin' | 'user' | 'guest'>('admin');
  const [debugMode, setDebugMode] = useState(false);
  const [editableLayout, setEditableLayout] = useState(false);

  // Sample user contexts
  const userContexts: Record<string, ManifestContext> = {
    admin: {
      user: {
        id: 'admin-1',
        role: 'admin',
        permissions: ['read', 'write', 'admin', 'delete', 'manage_users'],
        tenantId: 'tenant-1',
      },
      tenant: {
        id: 'tenant-1',
        features: ['feature-1', 'feature-2', 'advanced-analytics', 'ai-chat'],
        settings: { theme: 'dark', language: 'en' },
      },
      debug: debugMode,
    },
    user: {
      user: {
        id: 'user-1',
        role: 'user',
        permissions: ['read', 'write'],
        tenantId: 'tenant-1',
      },
      tenant: {
        id: 'tenant-1',
        features: ['feature-1'],
        settings: { theme: 'light', language: 'en' },
      },
      debug: debugMode,
    },
    guest: {
      user: {
        id: 'guest-1',
        role: 'guest',
        permissions: ['read'],
        tenantId: 'tenant-1',
      },
      tenant: {
        id: 'tenant-1',
        features: [],
        settings: { theme: 'light', language: 'en' },
      },
      debug: debugMode,
    },
  };

  // Sample dashboard layout manifest
  const dashboardLayout: ManifestComponent = {
    id: 'main-dashboard',
    type: 'grid',
    props: {
      columns: 3,
      className: 'p-6',
    },
    children: [
      // Welcome Card
      {
        id: 'welcome-card',
        type: 'card',
        props: {
          className: 'bg-gradient-to-r from-blue-500 to-purple-600 text-white',
        },
        children: [
          {
            id: 'welcome-heading',
            type: 'heading',
            props: {
              level: 2,
              content: 'Welcome to AI-BOS',
              className: 'text-white mb-2',
            },
          },
          {
            id: 'welcome-text',
            type: 'text',
            props: {
              content: 'Your intelligent business operations platform',
              className: 'text-blue-100',
            },
          },
        ],
      },

      // AI Chat Card (Admin/User only)
      {
        id: 'ai-chat-card',
        type: 'card',
        permissions: ['read', 'write'],
        conditions: [
          {
            type: 'feature_flag',
            value: 'ai-chat',
            operator: 'contains',
          },
        ],
        props: {
          className: 'bg-green-50 border-green-200',
        },
        children: [
          {
            id: 'ai-chat-heading',
            type: 'heading',
            props: {
              level: 3,
              content: 'AI Assistant',
              className: 'text-green-800 mb-2',
            },
          },
          {
            id: 'ai-chat-text',
            type: 'text',
            props: {
              content: 'Chat with our AI assistant for help and insights',
              className: 'text-green-700 mb-4',
            },
          },
          {
            id: 'ai-chat-button',
            type: 'button',
            props: {
              children: 'Start Chat',
              variant: 'success',
              onClick: () => alert('AI Chat opened!'),
            },
          },
        ],
      },

      // Analytics Card (Admin only)
      {
        id: 'analytics-card',
        type: 'card',
        permissions: ['admin'],
        conditions: [
          {
            type: 'feature_flag',
            value: 'advanced-analytics',
            operator: 'contains',
          },
        ],
        props: {
          className: 'bg-purple-50 border-purple-200',
        },
        children: [
          {
            id: 'analytics-heading',
            type: 'heading',
            props: {
              level: 3,
              content: 'Advanced Analytics',
              className: 'text-purple-800 mb-2',
            },
          },
          {
            id: 'analytics-text',
            type: 'text',
            props: {
              content: 'View detailed analytics and performance metrics',
              className: 'text-purple-700 mb-4',
            },
          },
          {
            id: 'analytics-button',
            type: 'button',
            props: {
              children: 'View Analytics',
              variant: 'outline',
              onClick: () => alert('Analytics opened!'),
            },
          },
        ],
      },

      // User Management Card (Admin only)
      {
        id: 'user-management-card',
        type: 'card',
        permissions: ['manage_users'],
        props: {
          className: 'bg-red-50 border-red-200',
        },
        children: [
          {
            id: 'user-management-heading',
            type: 'heading',
            props: {
              level: 3,
              content: 'User Management',
              className: 'text-red-800 mb-2',
            },
          },
          {
            id: 'user-management-text',
            type: 'text',
            props: {
              content: 'Manage users, roles, and permissions',
              className: 'text-red-700 mb-4',
            },
          },
          {
            id: 'user-management-button',
            type: 'button',
            props: {
              children: 'Manage Users',
              variant: 'destructive',
              onClick: () => alert('User Management opened!'),
            },
          },
        ],
      },

      // Settings Card (All users)
      {
        id: 'settings-card',
        type: 'card',
        props: {
          className: 'bg-gray-50 border-gray-200',
        },
        children: [
          {
            id: 'settings-heading',
            type: 'heading',
            props: {
              level: 3,
              content: 'Settings',
              className: 'text-gray-800 mb-2',
            },
          },
          {
            id: 'settings-text',
            type: 'text',
            props: {
              content: 'Configure your account and preferences',
              className: 'text-gray-700 mb-4',
            },
          },
          {
            id: 'settings-button',
            type: 'button',
            props: {
              children: 'Open Settings',
              variant: 'secondary',
              onClick: () => alert('Settings opened!'),
            },
          },
        ],
      },

      // Debug Info Card (Debug mode only)
      {
        id: 'debug-card',
        type: 'card',
        conditions: [
          {
            type: 'custom',
            value: true,
            operator: 'equals',
          },
        ],
        metadata: {
          debug: true,
          version: '1.0.0',
          description: 'Debug information card',
        },
        props: {
          className: 'bg-yellow-50 border-yellow-200',
        },
        children: [
          {
            id: 'debug-heading',
            type: 'heading',
            props: {
              level: 3,
              content: 'Debug Information',
              className: 'text-yellow-800 mb-2',
            },
          },
          {
            id: 'debug-text',
            type: 'text',
            props: {
              content: 'This card is only visible in debug mode',
              className: 'text-yellow-700',
            },
          },
        ],
      },
    ],
  };

  // Simple component demo
  const simpleComponentDemo: ManifestComponent = {
    id: 'simple-demo',
    type: 'container',
    props: {
      className: 'space-y-4',
    },
    children: [
      {
        id: 'demo-heading',
        type: 'heading',
        props: {
          level: 1,
          content: 'Manifest-Driven UI Demo',
          className: 'text-3xl font-bold text-gray-900',
        },
      },
      {
        id: 'demo-description',
        type: 'text',
        props: {
          content:
            'This demonstrates how UI components can be dynamically rendered based on manifest configurations, user permissions, and conditions.',
          className: 'text-gray-600 text-lg',
        },
      },
      {
        id: 'demo-button',
        type: 'button',
        props: {
          children: 'Click Me!',
          variant: 'primary',
          onClick: () => alert('Button clicked!'),
        },
      },
    ],
  };

  const currentContext = userContexts[currentUserRole];

  return (
    <div className='min-h-screen bg-gray-50'>
      {/* Header */}
      <header className='bg-white shadow-sm border-b'>
        <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8'>
          <div className='flex justify-between items-center py-4'>
            <h1 className='text-2xl font-bold text-gray-900'>AI-BOS Manifest Demo</h1>

            {/* Controls */}
            <div className='flex items-center space-x-4'>
              {/* User Role Selector */}
              <div className='flex items-center space-x-2'>
                <label className='text-sm font-medium text-gray-700'>User Role:</label>
                <select
                  value={currentUserRole}
                  onChange={(e) => setCurrentUserRole(e.target.value as any)}
                  className='border border-gray-300 rounded-md px-3 py-1 text-sm'
                >
                  <option value='admin'>Admin</option>
                  <option value='user'>User</option>
                  <option value='guest'>Guest</option>
                </select>
              </div>

              {/* Debug Mode Toggle */}
              <div className='flex items-center space-x-2'>
                <label className='text-sm font-medium text-gray-700'>Debug Mode:</label>
                <input
                  type='checkbox'
                  checked={debugMode}
                  onChange={(e) => setDebugMode(e.target.checked)}
                  className='rounded border-gray-300'
                />
              </div>

              {/* Editable Layout Toggle */}
              <div className='flex items-center space-x-2'>
                <label className='text-sm font-medium text-gray-700'>Editable Layout:</label>
                <input
                  type='checkbox'
                  checked={editableLayout}
                  onChange={(e) => setEditableLayout(e.target.checked)}
                  className='rounded border-gray-300'
                />
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8'>
        {/* Current Context Info */}
        <div className='mb-8 p-4 bg-white rounded-lg shadow-sm border'>
          <h2 className='text-lg font-semibold text-gray-900 mb-2'>Current Context</h2>
          <div className='grid grid-cols-1 md:grid-cols-3 gap-4 text-sm'>
            <div>
              <strong>User Role:</strong> {currentContext.user?.role}
            </div>
            <div>
              <strong>Permissions:</strong> {currentContext.user?.permissions.join(', ')}
            </div>
            <div>
              <strong>Features:</strong> {currentContext.tenant?.features.join(', ') || 'None'}
            </div>
          </div>
        </div>

        {/* Simple Component Demo */}
        <div className='mb-8'>
          <h2 className='text-xl font-semibold text-gray-900 mb-4'>Simple Component Demo</h2>
          <div className='bg-white rounded-lg shadow-sm border p-6'>
            <ManifestRenderer
              manifest={simpleComponentDemo}
              context={currentContext}
              onComponentRender={(componentId, success) => {
                if (debugMode) {
                  console.log(
                    `Component ${componentId} rendered: ${success ? 'success' : 'failed'}`
                  );
                }
              }}
              onError={(error, componentId) => {
                console.error(`Error in component ${componentId}:`, error);
              }}
            />
          </div>
        </div>

        {/* Dashboard Layout Demo */}
        <div>
          <h2 className='text-xl font-semibold text-gray-900 mb-4'>Dashboard Layout Demo</h2>
          <DashboardLayout
            layout={dashboardLayout}
            context={currentContext}
            editable={editableLayout}
            responsive={true}
            onLayoutChange={(newLayout) => {
              if (debugMode) {
                console.log('Layout changed:', newLayout);
              }
            }}
            onComponentRender={(componentId, success) => {
              if (debugMode) {
                console.log(
                  `Dashboard component ${componentId} rendered: ${success ? 'success' : 'failed'}`
                );
              }
            }}
            onError={(error, componentId) => {
              console.error(`Dashboard error in component ${componentId}:`, error);
            }}
          />
        </div>

        {/* Debug Information */}
        {debugMode && (
          <div className='mt-8 p-4 bg-blue-50 border border-blue-200 rounded-lg'>
            <h3 className='text-lg font-semibold text-blue-900 mb-2'>Debug Information</h3>
            <div className='text-sm text-blue-800 space-y-1'>
              <div>
                <strong>Current User Role:</strong> {currentUserRole}
              </div>
              <div>
                <strong>User Permissions:</strong> {currentContext.user?.permissions.join(', ')}
              </div>
              <div>
                <strong>Tenant Features:</strong>{' '}
                {currentContext.tenant?.features.join(', ') || 'None'}
              </div>
              <div>
                <strong>Debug Mode:</strong> {debugMode ? 'Enabled' : 'Disabled'}
              </div>
              <div>
                <strong>Editable Layout:</strong> {editableLayout ? 'Enabled' : 'Disabled'}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default ManifestDemo;
