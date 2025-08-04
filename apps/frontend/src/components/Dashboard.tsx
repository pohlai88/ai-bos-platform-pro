import React, { useState, useCallback } from 'react';
import ManifestRenderer, { ManifestComponent, ManifestContext } from './ManifestRenderer';
import { Button } from './ui/Button';

/**
 * Main Dashboard Component
 */
export interface DashboardProps {
  userId?: string;
  userRole?: string;
  tenantId?: string;
  debugMode?: boolean;
  layout?: 'default' | 'compact' | 'expanded' | 'analytics';
}

const Dashboard: React.FC<DashboardProps> = ({
  userId = 'user-1',
  userRole = 'user',
  tenantId = 'tenant-1',
  debugMode = false,
  layout = 'default',
}) => {
  const [currentLayout] = useState(layout);

  // User context based on role
  const getUserContext = useCallback((): ManifestContext => {
    const baseContext = {
      user: {
        id: userId,
        role: userRole,
        tenantId: tenantId,
        permissions: getPermissionsForRole(userRole),
      },
      tenant: {
        id: tenantId,
        features: getFeaturesForRole(userRole),
        settings: { theme: 'light', language: 'en' },
      },
      debug: debugMode,
    };
    return baseContext;
  }, [userId, userRole, tenantId, debugMode]);

  // Get permissions based on user role
  const getPermissionsForRole = (role: string): string[] => {
    switch (role) {
      case 'admin':
        return ['read', 'write', 'admin', 'delete', 'manage_users', 'manage_tenants'];
      case 'manager':
        return ['read', 'write', 'manage_team', 'view_analytics'];
      case 'user':
        return ['read', 'write', 'create_content'];
      case 'guest':
        return ['read'];
      default:
        return ['read'];
    }
  };

  // Get features based on user role
  const getFeaturesForRole = (role: string): string[] => {
    switch (role) {
      case 'admin':
        return [
          'feature-1',
          'feature-2',
          'advanced-analytics',
          'ai-chat',
          'user-management',
          'system-admin',
        ];
      case 'manager':
        return ['feature-1', 'feature-2', 'analytics', 'team-management'];
      case 'user':
        return ['feature-1', 'basic-analytics'];
      case 'guest':
        return ['feature-1'];
      default:
        return ['feature-1'];
    }
  };

  // Handle component render events
  const handleComponentRender = useCallback(
    (componentId: string, rendered: boolean) => {
      if (debugMode) {
        console.log(`Component ${componentId} rendered: ${rendered}`);
      }
    },
    [debugMode]
  );

  // Handle errors
  const handleError = useCallback((error: Error, componentId: string) => {
    console.error(`Dashboard error in component ${componentId}:`, error);
  }, []);

  // Get manifest based on current layout
  const getDashboardManifest = useCallback((): ManifestComponent => {
    const baseManifest: ManifestComponent = {
      id: 'main-dashboard',
      type: 'grid',
      props: {
        columns: getColumnsForLayout(currentLayout),
        className: 'p-6 gap-6',
      },
      children: [
        // Header Section
        {
          id: 'dashboard-header',
          type: 'card',
          props: {
            className: 'col-span-full bg-gradient-to-r from-blue-600 to-purple-600 text-white p-6',
          },
          children: [
            {
              id: 'header-content',
              type: 'grid',
              props: { columns: 3, className: 'items-center' },
              children: [
                {
                  id: 'welcome-section',
                  type: 'text',
                  props: {
                    content: `Welcome back, ${userRole}!`,
                    className: 'text-2xl font-bold',
                  },
                },
                {
                  id: 'stats-section',
                  type: 'text',
                  props: {
                    content: 'Active Sessions: 89',
                    className: 'text-center text-blue-100',
                  },
                },
                {
                  id: 'layout-controls',
                  type: 'button',
                  props: {
                    children: 'Dashboard Ready',
                    onClick: () => console.log('Dashboard ready'),
                    className: 'bg-white text-blue-600 hover:bg-blue-50',
                  },
                },
              ],
            },
          ],
        },
        // Quick Actions Card
        {
          id: 'quick-actions',
          type: 'card',
          props: {
            className: 'bg-white shadow-sm',
          },
          children: [
            {
              id: 'quick-actions-header',
              type: 'heading',
              props: {
                level: 3,
                content: 'Quick Actions',
                className: 'text-lg font-semibold mb-4',
              },
            },
            {
              id: 'quick-actions-grid',
              type: 'grid',
              props: { columns: 2, className: 'gap-3' },
              children: [
                {
                  id: 'action-1',
                  type: 'button',
                  props: {
                    children: '📊 View Analytics',
                    onClick: () => console.log('Analytics clicked'),
                    className: 'bg-blue-500 text-white hover:bg-blue-600',
                  },
                },
                {
                  id: 'action-2',
                  type: 'button',
                  props: {
                    children: '💬 AI Chat',
                    onClick: () => console.log('AI Chat clicked'),
                    className: 'bg-green-500 text-white hover:bg-green-600',
                  },
                },
              ],
            },
          ],
        },
      ],
    };
    return baseManifest;
  }, [currentLayout, userRole]);

  // Get columns for different layouts
  const getColumnsForLayout = (layout: string): number => {
    switch (layout) {
      case 'compact':
        return 2;
      case 'expanded':
        return 4;
      case 'analytics':
        return 3;
      default:
        return 3;
    }
  };

  return (
    <div className='min-h-screen bg-gray-50'>
      <ManifestRenderer
        manifest={getDashboardManifest()}
        context={getUserContext()}
        onComponentRender={handleComponentRender}
        onError={handleError}
        fallbackComponent={
          <div className='p-6 text-center'>
            <p className='text-red-600'>Failed to load dashboard</p>
            <Button onClick={() => window.location.reload()}>Reload Dashboard</Button>
          </div>
        }
      />
    </div>
  );
};

export default Dashboard;
