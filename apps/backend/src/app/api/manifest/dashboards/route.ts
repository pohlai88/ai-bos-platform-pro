import { NextRequest, NextResponse } from 'next/server';
import { requireAuth, AuthenticatedRequest } from '../../../../middleware/auth';
import { standardRateLimit } from '../../../../middleware/rateLimit';
import { cors } from '../../../../middleware/cors';
import { createSuccessResponse, createErrorResponse } from '../../../../lib/validation';

/**
 * Manifest Dashboards API
 * 
 * Handles CRUD operations for dashboard manifests including:
 * - GET: Retrieve dashboard manifests for user/tenant
 * - POST: Create new dashboard manifest
 * - PUT: Update existing dashboard manifest
 * - DELETE: Delete dashboard manifest
 */

const withMiddleware = (handler: (req: AuthenticatedRequest) => Promise<NextResponse>) => {
    return cors(standardRateLimit(requireAuth(handler)));
};

// In-memory storage for manifests (replace with database in production)
const manifestStore = new Map<string, any>();

// Sample dashboard manifests
const defaultManifests = {
    'default-dashboard': {
        id: 'default-dashboard',
        name: 'Default Dashboard',
        description: 'Standard dashboard layout for all users',
        version: '1.0.0',
        layout: 'default',
        components: {
            id: 'main-dashboard',
            type: 'grid',
            props: {
                columns: 3,
                className: 'p-6 gap-6'
            },
            children: [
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
                                        content: 'Welcome back!',
                                        className: 'text-2xl font-bold'
                                    }
                                },
                                {
                                    id: 'stats-section',
                                    type: 'text',
                                    props: {
                                        content: 'Active Sessions: 0',
                                        className: 'text-center text-blue-100'
                                    }
                                },
                                {
                                    id: 'layout-controls',
                                    type: 'button',
                                    props: {
                                        children: 'Change Layout',
                                        className: 'bg-white text-blue-600 hover:bg-blue-50'
                                    }
                                }
                            ]
                        }
                    ]
                }
            ]
        },
        permissions: ['read'],
        tenantId: 'default',
        createdBy: 'system',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    },
    'admin-dashboard': {
        id: 'admin-dashboard',
        name: 'Admin Dashboard',
        description: 'Administrative dashboard with full controls',
        version: '1.0.0',
        layout: 'expanded',
        components: {
            id: 'admin-dashboard',
            type: 'grid',
            props: {
                columns: 4,
                className: 'p-6 gap-6'
            },
            children: [
                {
                    id: 'admin-header',
                    type: 'card',
                    props: {
                        className: 'col-span-full bg-gradient-to-r from-red-600 to-purple-600 text-white p-6'
                    },
                    children: [
                        {
                            id: 'admin-welcome',
                            type: 'text',
                            props: {
                                content: 'Admin Dashboard',
                                className: 'text-2xl font-bold'
                            }
                        }
                    ]
                },
                {
                    id: 'admin-controls',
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
                        }
                    ]
                }
            ]
        },
        permissions: ['admin'],
        tenantId: 'default',
        createdBy: 'system',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    }
};

// Initialize with default manifests
Object.entries(defaultManifests).forEach(([id, manifest]) => {
    manifestStore.set(id, manifest);
});

export const GET = withMiddleware(async (request: AuthenticatedRequest) => {
    try {
        const { searchParams } = new URL(request.url);
        const manifestId = searchParams.get('id');
        const tenantId = request.user?.tenantId || 'default';
        const userRole = request.user?.role || 'user';

        if (manifestId) {
            // Get specific manifest
            const manifest = manifestStore.get(manifestId);
            if (!manifest) {
                return createErrorResponse('Manifest not found', 404);
            }

            // Check permissions
            if (!manifest.permissions.includes(userRole) && !manifest.permissions.includes('*')) {
                return createErrorResponse('Access denied', 403);
            }

            return createSuccessResponse(manifest, 'Manifest retrieved successfully');
        } else {
            // Get all manifests for user/tenant
            const userManifests = Array.from(manifestStore.values())
                .filter(manifest => 
                    manifest.tenantId === tenantId &&
                    (manifest.permissions.includes(userRole) || manifest.permissions.includes('*'))
                )
                .map(manifest => ({
                    id: manifest.id,
                    name: manifest.name,
                    description: manifest.description,
                    version: manifest.version,
                    layout: manifest.layout,
                    permissions: manifest.permissions,
                    createdAt: manifest.createdAt,
                    updatedAt: manifest.updatedAt
                }));

            return createSuccessResponse(userManifests, 'Manifests retrieved successfully');
        }
    } catch (error) {
        console.error('Error fetching manifests:', error);
        return createErrorResponse('Failed to fetch manifests', 500);
    }
});

export const POST = withMiddleware(async (request: AuthenticatedRequest) => {
    try {
        const body = await request.json();
        const { name, description, layout, components, permissions } = body;
        const tenantId = request.user?.tenantId || 'default';
        const userId = request.user?.id || 'unknown';

        // Validation
        if (!name || !components) {
            return createErrorResponse('Name and components are required', 400);
        }

        // Generate unique ID
        const manifestId = `manifest-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

        const newManifest = {
            id: manifestId,
            name,
            description: description || '',
            version: '1.0.0',
            layout: layout || 'default',
            components,
            permissions: permissions || ['read'],
            tenantId,
            createdBy: userId,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        manifestStore.set(manifestId, newManifest);

        return createSuccessResponse(newManifest, 'Manifest created successfully', 201);
    } catch (error) {
        console.error('Error creating manifest:', error);
        return createErrorResponse('Failed to create manifest', 500);
    }
});

export const PUT = withMiddleware(async (request: AuthenticatedRequest) => {
    try {
        const { searchParams } = new URL(request.url);
        const manifestId = searchParams.get('id');
        const body = await request.json();
        const { name, description, layout, components, permissions } = body;
        const tenantId = request.user?.tenantId || 'default';
        const userId = request.user?.id || 'unknown';

        if (!manifestId) {
            return createErrorResponse('Manifest ID is required', 400);
        }

        const existingManifest = manifestStore.get(manifestId);
        if (!existingManifest) {
            return createErrorResponse('Manifest not found', 404);
        }

        // Check permissions
        if (existingManifest.tenantId !== tenantId) {
            return createErrorResponse('Access denied', 403);
        }

        const updatedManifest = {
            ...existingManifest,
            name: name || existingManifest.name,
            description: description || existingManifest.description,
            layout: layout || existingManifest.layout,
            components: components || existingManifest.components,
            permissions: permissions || existingManifest.permissions,
            updatedBy: userId,
            updatedAt: new Date().toISOString()
        };

        manifestStore.set(manifestId, updatedManifest);

        return createSuccessResponse(updatedManifest, 'Manifest updated successfully');
    } catch (error) {
        console.error('Error updating manifest:', error);
        return createErrorResponse('Failed to update manifest', 500);
    }
});

export const DELETE = withMiddleware(async (request: AuthenticatedRequest) => {
    try {
        const { searchParams } = new URL(request.url);
        const manifestId = searchParams.get('id');
        const tenantId = request.user?.tenantId || 'default';

        if (!manifestId) {
            return createErrorResponse('Manifest ID is required', 400);
        }

        const existingManifest = manifestStore.get(manifestId);
        if (!existingManifest) {
            return createErrorResponse('Manifest not found', 404);
        }

        // Check permissions
        if (existingManifest.tenantId !== tenantId) {
            return createErrorResponse('Access denied', 403);
        }

        // Prevent deletion of system manifests
        if (existingManifest.createdBy === 'system') {
            return createErrorResponse('Cannot delete system manifests', 403);
        }

        manifestStore.delete(manifestId);

        return createSuccessResponse({ id: manifestId }, 'Manifest deleted successfully');
    } catch (error) {
        console.error('Error deleting manifest:', error);
        return createErrorResponse('Failed to delete manifest', 500);
    }
}); 