import React, { useState, useEffect, useCallback } from 'react';
import ManifestRenderer, {
  ManifestComponent,
  ManifestContext,
  ManifestCondition
} from './ManifestRenderer';
import { Button } from './ui/Button';
import { Modal } from './ui/Modal';
import { manifestApi, Manifest, ManifestTemplate } from '../lib/api/manifest';

/**
 * Main Dashboard Component
 *
 * Integrates the ManifestRenderer with dynamic layouts, real-time updates,
 * and comprehensive dashboard functionality. Supports multiple layouts,
 * user contexts, and manifest management with API integration.
 */

export interface DashboardProps {
  userId?: string;
  userRole?: string;
  tenantId?: string;
  debugMode?: boolean;
  layout?: 'default' | 'compact' | 'expanded' | 'analytics';
  manifestId?: string; // Optional: Load specific manifest from API
}

export interface DashboardStats {
  totalUsers: number;
  activeSessions: number;
  systemHealth: 'healthy' | 'warning' | 'critical';
  lastUpdate: Date;
}

const Dashboard: React.FC<DashboardProps> = ({
  userId = 'user-1',
  userRole = 'user',
  tenantId = 'tenant-1',
  debugMode = false,
  layout = 'default',
  manifestId
}) => {
  const [currentLayout, setCurrentLayout] = useState(layout);
  const [stats, setStats] = useState<DashboardStats>({
    totalUsers: 1250,
    activeSessions: 89,
    systemHealth: 'healthy',
    lastUpdate: new Date()
  });
  const [isLoading, setIsLoading] = useState(false);
  const [showLayoutModal, setShowLayoutModal] = useState(false);
  const [renderCount, setRenderCount] = useState(0);

  // API Integration State
  const [currentManifest, setCurrentManifest] = useState<Manifest | null>(null);
  const [availableManifests, setAvailableManifests] = useState<Manifest[]>([]);
  const [availableTemplates, setAvailableTemplates] = useState<ManifestTemplate[]>([]);
  const [apiError, setApiError] = useState<string | null>(null);
  const [showManifestSelector, setShowManifestSelector] = useState(false);

  // Load manifests from API on component mount
  useEffect(() => {
    loadManifests();
    loadTemplates();
  }, []);

  // Load specific manifest if manifestId is provided
  useEffect(() => {
    if (manifestId) {
      loadSpecificManifest(manifestId);
    }
  }, [manifestId]);

  // Load all available manifests
  const loadManifests = async () => {
    try {
      setIsLoading(true);
      setApiError(null);

      const response = await manifestApi.getManifests();
      if (response.success && response.data) {
        setAvailableManifests(response.data);

        // Set current manifest to first available or default
        if (response.data.length > 0 && !currentManifest) {
          setCurrentManifest(response.data[0]);
        }
      } else {
        setApiError(response.message || 'Failed to load manifests');
      }
    } catch (error) {
      console.error('Error loading manifests:', error);
      setApiError('Failed to load manifests from API');
    } finally {
      setIsLoading(false);
    }
  };

  // Load specific manifest by ID
  const loadSpecificManifest = async (id: string) => {
    try {
      setIsLoading(true);
      setApiError(null);

      const response = await manifestApi.getManifest(id);
      if (response.success && response.data) {
        setCurrentManifest(response.data);
      } else {
        setApiError(response.message || 'Failed to load manifest');
      }
    } catch (error) {
      console.error('Error loading manifest:', error);
      setApiError('Failed to load manifest from API');
    } finally {
      setIsLoading(false);
    }
  };

  // Load available templates
  const loadTemplates = async () => {
    try {
      const response = await manifestApi.getTemplates();
      if (response.success && response.data) {
        setAvailableTemplates(response.data);
      }
    } catch (error) {
      console.error('Error loading templates:', error);
    }
  };

  // Create manifest from template
  const createFromTemplate = async (template: ManifestTemplate) => {
    try {
      setIsLoading(true);
      setApiError(null);

      const newManifest = manifestApi.templateToManifest(template, {
        name: `${template.name} - ${new Date().toLocaleDateString()}`,
        layout: currentLayout,
      });

      const response = await manifestApi.createManifest(newManifest);
      if (response.success && response.data) {
        setCurrentManifest(response.data);
        setAvailableManifests(prev => [...prev, response.data!]);
        setShowManifestSelector(false);
      } else {
        setApiError(response.message || 'Failed to create manifest');
      }
    } catch (error) {
      console.error('Error creating manifest from template:', error);
      setApiError('Failed to create manifest from template');
    } finally {
      setIsLoading(false);
    }
  };

  // Update stats periodically
  useEffect(() => {
    const interval = setInterval(() => {
      setStats(prev => ({
        ...prev,
        activeSessions: Math.floor(Math.random() * 50) + 50,
        lastUpdate: new Date()
      }));
    }, 30000); // Update every 30 seconds

    return () => clearInterval(interval);
  }, []);

  // User context based on role
  const getUserContext = useCallback((): ManifestContext => {
    const baseContext = {
      user: {
        id: userId,
        role: userRole,
        tenantId: tenantId,
        permissions: getPermissionsForRole(userRole)
      },
      tenant: {
        id: tenantId,
        features: getFeaturesForRole(userRole),
        settings: { theme: 'light', language: 'en' }
      },
      debug: debugMode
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
        return ['feature-1', 'feature-2', 'advanced-analytics', 'ai-chat', 'user-management', 'system-admin'];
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
  const handleComponentRender = useCallback((componentId: string, rendered: boolean) => {
    if (debugMode) {
      console.log(`Component ${componentId} rendered: ${rendered}`);
    }
    setRenderCount(prev => prev + 1);
  }, [debugMode]);

  // Handle errors
  const handleError = useCallback((error: Error, componentId: string) => {
    console.error(`Dashboard error in component ${componentId}:`, error);
    // In production, this would send to error tracking service
  }, []);

  // Get manifest based on current layout and API data
  const getDashboardManifest = useCallback((): ManifestComponent => {
    // If we have a manifest from API, use it
    if (currentManifest) {
      return currentManifest.components;
    }

    // Fallback to default manifest
    const baseManifest: ManifestComponent = {
      id: 'main-dashboard',
      type: 'grid',
      props: {
        columns: getColumnsForLayout(currentLayout),
        className: 'p-6 gap-6'
      },
      children: [
        // Header Section
        {
          id: 'dashboard-header',
          type: 'card',
          props: {
            className: 'col-span-full bg-gradient-to-r from-blue-600 to-purple-600 text-white p-6'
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
                    className: 'text-2xl font-bold'
                  }
                },
                {
                  id: 'stats-section',
                  type: 'text',
                  props: {
                    content: `Active Sessions: ${stats.activeSessions}`,
                    className: 'text-center text-blue-100'
                  }
                },
                {
                  id: 'layout-controls',
                  type: 'button',
                  props: {
                    children: 'Change Layout',
                    onClick: () => setShowLayoutModal(true),
                    className: 'bg-white text-blue-600 hover:bg-blue-50'
                  }
                }
              ]
            }
          ]
        },

        // Quick Actions Card
        {
          id: 'quick-actions',
          type: 'card',
          props: {
            className: 'bg-white shadow-sm'
          },
          children: [
            {
              id: 'quick-actions-header',
              type: 'heading',
              props: {
                level: 3,
                content: 'Quick Actions',
                className: 'text-lg font-semibold mb-4'
              }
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
                    className: 'bg-blue-500 text-white hover:bg-blue-600'
                  }
                },
                {
                  id: 'action-2',
                  type: 'button',
                  props: {
                    children: '💬 AI Chat',
                    onClick: () => console.log('AI Chat clicked'),
                    className: 'bg-green-500 text-white hover:bg-green-600'
                  }
                },
                {
                  id: 'action-3',
                  type: 'button',
                  props: {
                    children: '⚙️ Settings',
                    onClick: () => console.log('Settings clicked'),
                    className: 'bg-gray-500 text-white hover:bg-gray-600'
                  }
                },
                {
                  id: 'action-4',
                  type: 'button',
                  props: {
                    children: '📝 New Document',
                    onClick: () => console.log('New Document clicked'),
                    className: 'bg-purple-500 text-white hover:bg-purple-600'
                  }
                }
              ]
            }
          ]
        },

        // System Status Card
        {
          id: 'system-status',
          type: 'card',
          props: {
            className: 'bg-white shadow-sm'
          },
          children: [
            {
              id: 'status-header',
              type: 'heading',
              props: {
                level: 3,
                content: 'System Status',
                className: 'text-lg font-semibold mb-4'
              }
            },
            {
              id: 'status-content',
              type: 'grid',
              props: { columns: 2, className: 'gap-4' },
              children: [
                {
                  id: 'health-status',
                  type: 'text',
                  props: {
                    content: `Health: ${stats.systemHealth}`,
                    className: `text-sm ${getHealthColor(stats.systemHealth)}`
                  }
                },
                {
                  id: 'total-users',
                  type: 'text',
                  props: {
                    content: `Total Users: ${stats.totalUsers.toLocaleString()}`,
                    className: 'text-sm text-gray-600'
                  }
                },
                {
                  id: 'last-update',
                  type: 'text',
                  props: {
                    content: `Last Update: ${stats.lastUpdate.toLocaleTimeString()}`,
                    className: 'text-sm text-gray-500'
                  }
                },
                {
                  id: 'render-count',
                  type: 'text',
                  props: {
                    content: `Components Rendered: ${renderCount}`,
                    className: 'text-sm text-gray-500'
                  }
                }
              ]
            }
          ]
        },

        // Admin Only Section
        {
          id: 'admin-section',
          type: 'card',
          permissions: ['admin'],
          props: {
            className: 'bg-red-50 border-red-200'
          },
          children: [
            {
              id: 'admin-header',
              type: 'heading',
              props: {
                level: 3,
                content: 'Admin Controls',
                className: 'text-lg font-semibold mb-4 text-red-800'
              }
            },
            {
              id: 'admin-actions',
              type: 'grid',
              props: { columns: 2, className: 'gap-3' },
              children: [
                {
                  id: 'admin-action-1',
                  type: 'button',
                  props: {
                    children: '👥 Manage Users',
                    onClick: () => console.log('Manage Users clicked'),
                    className: 'bg-red-500 text-white hover:bg-red-600'
                  }
                },
                {
                  id: 'admin-action-2',
                  type: 'button',
                  props: {
                    children: '🔧 System Settings',
                    onClick: () => console.log('System Settings clicked'),
                    className: 'bg-red-600 text-white hover:bg-red-700'
                  }
                }
              ]
            }
          ]
        },

        // Analytics Section (Manager/Admin only)
        {
          id: 'analytics-section',
          type: 'card',
          conditions: [
            {
              type: 'user_role',
              value: 'manager',
              operator: 'equals'
            }
          ],
          props: {
            className: 'bg-blue-50 border-blue-200'
          },
          children: [
            {
              id: 'analytics-header',
              type: 'heading',
              props: {
                level: 3,
                content: 'Analytics Overview',
                className: 'text-lg font-semibold mb-4 text-blue-800'
              }
            },
            {
              id: 'analytics-content',
              type: 'text',
              props: {
                content: 'Advanced analytics and reporting features available for managers and admins.',
                className: 'text-blue-700'
              }
            }
          ]
        }
      ]
    };

    return baseManifest;
  }, [currentLayout, userRole, stats, renderCount, currentManifest]);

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

  // Get health status color
  const getHealthColor = (health: string): string => {
    switch (health) {
      case 'healthy':
        return 'text-green-600';
      case 'warning':
        return 'text-yellow-600';
      case 'critical':
        return 'text-red-600';
      default:
        return 'text-gray-600';
    }
  };

  // Layout selection modal
  const layoutModal = (
    <Modal
      isOpen={showLayoutModal}
      onClose={() => setShowLayoutModal(false)}
      title="Select Dashboard Layout"
    >
      <div className="grid grid-cols-2 gap-4 p-4">
        {['default', 'compact', 'expanded', 'analytics'].map((layoutOption) => (
          <Button
            key={layoutOption}
            onClick={() => {
              setCurrentLayout(layoutOption as any);
              setShowLayoutModal(false);
            }}
            className={`p-4 text-center ${currentLayout === layoutOption
                ? 'bg-blue-500 text-white'
                : 'bg-gray-100 hover:bg-gray-200'
              }`}
          >
            <div className="font-semibold capitalize">{layoutOption}</div>
            <div className="text-sm opacity-75">
              {layoutOption === 'default' && 'Standard 3-column layout'}
              {layoutOption === 'compact' && '2-column compact view'}
              {layoutOption === 'expanded' && '4-column wide layout'}
              {layoutOption === 'analytics' && 'Analytics-focused layout'}
            </div>
          </Button>
        ))}
      </div>
    </Modal>
  );

  // Manifest selector modal
  const manifestSelectorModal = (
    <Modal
      isOpen={showManifestSelector}
      onClose={() => setShowManifestSelector(false)}
      title="Select Dashboard Manifest"
    >
      <div className="space-y-4 p-4">
        {/* Available Manifests */}
        <div>
          <h3 className="font-semibold mb-2">Available Manifests</h3>
          <div className="space-y-2">
            {availableManifests.map((manifest) => (
              <Button
                key={manifest.id}
                onClick={() => {
                  setCurrentManifest(manifest);
                  setShowManifestSelector(false);
                }}
                className="w-full text-left p-3 bg-gray-50 hover:bg-gray-100"
              >
                <div className="font-medium">{manifest.name}</div>
                <div className="text-sm text-gray-600">{manifest.description}</div>
              </Button>
            ))}
          </div>
        </div>

        {/* Templates */}
        <div>
          <h3 className="font-semibold mb-2">Templates</h3>
          <div className="space-y-2">
            {availableTemplates.map((template) => (
              <Button
                key={template.id}
                onClick={() => createFromTemplate(template)}
                className="w-full text-left p-3 bg-blue-50 hover:bg-blue-100"
              >
                <div className="font-medium">{template.name}</div>
                <div className="text-sm text-gray-600">{template.description}</div>
                <div className="text-xs text-blue-600 capitalize">{template.category} • {template.metadata.difficulty}</div>
              </Button>
            ))}
          </div>
        </div>
      </div>
    </Modal>
  );

  return (
    <div className="min-h-screen bg-gray-50">
      {isLoading && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto"></div>
            <p className="mt-2 text-gray-600">Loading dashboard...</p>
          </div>
        </div>
      )}

      {/* API Error Display */}
      {apiError && (
        <div className="fixed top-4 left-4 right-4 z-40 bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
          <div className="flex justify-between items-center">
            <span>API Error: {apiError}</span>
            <Button
              onClick={() => setApiError(null)}
              className="text-red-700 hover:text-red-900"
            >
              ×
            </Button>
          </div>
        </div>
      )}

      {/* Manifest Controls */}
      <div className="fixed top-4 right-4 z-50 space-x-2">
        <Button
          onClick={() => setShowManifestSelector(true)}
          className="bg-green-600 text-white px-4 py-2 rounded-lg shadow-lg hover:bg-green-700 transition-colors"
        >
          📋 Manifests
        </Button>
        <Button
          onClick={() => setShowLayoutModal(true)}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg shadow-lg hover:bg-blue-700 transition-colors"
        >
          🎨 Layout
        </Button>
      </div>

      {/* Current Manifest Info */}
      {currentManifest && (
        <div className="fixed top-16 right-4 z-40 bg-white p-3 rounded-lg shadow-lg border">
          <div className="text-sm">
            <div className="font-semibold">{currentManifest.name}</div>
            <div className="text-gray-600">v{currentManifest.version || '1.0.0'}</div>
            <div className="text-gray-500 text-xs">{currentManifest.layout || 'default'} layout</div>
          </div>
        </div>
      )}

      <ManifestRenderer
        manifest={getDashboardManifest()}
        context={getUserContext()}
        onComponentRender={handleComponentRender}
        onError={handleError}
        fallbackComponent={
          <div className="p-6 text-center">
            <p className="text-red-600">Failed to load dashboard</p>
            <Button onClick={() => window.location.reload()}>
              Reload Dashboard
            </Button>
          </div>
        }
      />

      {layoutModal}
      {manifestSelectorModal}
    </div>
  );
};

export default Dashboard;
