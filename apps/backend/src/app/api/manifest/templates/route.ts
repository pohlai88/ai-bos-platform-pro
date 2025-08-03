import { NextRequest, NextResponse } from 'next/server';
import { requireAuth, AuthenticatedRequest } from '../../../../middleware/auth';
import { standardRateLimit } from '../../../../middleware/rateLimit';
import { cors } from '../../../../middleware/cors';
import { createSuccessResponse, createErrorResponse } from '../../../../lib/validation';

/**
 * Manifest Templates API
 * 
 * Provides pre-built manifest templates for common use cases
 * - GET: Retrieve available templates
 * - POST: Create custom template from existing manifest
 */

const withMiddleware = (handler: (req: AuthenticatedRequest) => Promise<NextResponse>) => {
    return cors(standardRateLimit(requireAuth(handler)));
};

// Pre-built manifest templates
const manifestTemplates = {
    'basic-dashboard': {
        id: 'basic-dashboard',
        name: 'Basic Dashboard',
        description: 'Simple dashboard with header and content area',
        category: 'dashboard',
        difficulty: 'beginner',
        components: {
            id: 'basic-dashboard',
            type: 'grid',
            props: {
                columns: 2,
                className: 'p-6 gap-6'
            },
            children: [
                {
                    id: 'header',
                    type: 'card',
                    props: {
                        className: 'col-span-full bg-blue-600 text-white p-4'
                    },
                    children: [
                        {
                            id: 'title',
                            type: 'heading',
                            props: {
                                level: 1,
                                content: 'Dashboard Title',
                                className: 'text-white'
                            }
                        }
                    ]
                },
                {
                    id: 'content',
                    type: 'card',
                    props: {
                        className: 'bg-white shadow-sm'
                    },
                    children: [
                        {
                            id: 'content-text',
                            type: 'text',
                            props: {
                                content: 'Your content goes here',
                                className: 'text-gray-600'
                            }
                        }
                    ]
                }
            ]
        },
        metadata: {
            tags: ['dashboard', 'basic', 'header'],
            estimatedComponents: 4,
            permissions: ['read']
        }
    },
    'analytics-dashboard': {
        id: 'analytics-dashboard',
        name: 'Analytics Dashboard',
        description: 'Dashboard with charts, metrics, and data visualization',
        category: 'analytics',
        difficulty: 'intermediate',
        components: {
            id: 'analytics-dashboard',
            type: 'grid',
            props: {
                columns: 3,
                className: 'p-6 gap-6'
            },
            children: [
                {
                    id: 'analytics-header',
                    type: 'card',
                    props: {
                        className: 'col-span-full bg-gradient-to-r from-purple-600 to-blue-600 text-white p-6'
                    },
                    children: [
                        {
                            id: 'analytics-title',
                            type: 'heading',
                            props: {
                                level: 1,
                                content: 'Analytics Dashboard',
                                className: 'text-white'
                            }
                        },
                        {
                            id: 'analytics-subtitle',
                            type: 'text',
                            props: {
                                content: 'Real-time data and insights',
                                className: 'text-purple-100'
                            }
                        }
                    ]
                },
                {
                    id: 'metric-card-1',
                    type: 'card',
                    props: {
                        className: 'bg-white shadow-sm'
                    },
                    children: [
                        {
                            id: 'metric-title-1',
                            type: 'heading',
                            props: {
                                level: 3,
                                content: 'Total Users',
                                className: 'text-gray-800'
                            }
                        },
                        {
                            id: 'metric-value-1',
                            type: 'text',
                            props: {
                                content: '1,234',
                                className: 'text-2xl font-bold text-blue-600'
                            }
                        }
                    ]
                },
                {
                    id: 'metric-card-2',
                    type: 'card',
                    props: {
                        className: 'bg-white shadow-sm'
                    },
                    children: [
                        {
                            id: 'metric-title-2',
                            type: 'heading',
                            props: {
                                level: 3,
                                content: 'Active Sessions',
                                className: 'text-gray-800'
                            }
                        },
                        {
                            id: 'metric-value-2',
                            type: 'text',
                            props: {
                                content: '89',
                                className: 'text-2xl font-bold text-green-600'
                            }
                        }
                    ]
                },
                {
                    id: 'metric-card-3',
                    type: 'card',
                    props: {
                        className: 'bg-white shadow-sm'
                    },
                    children: [
                        {
                            id: 'metric-title-3',
                            type: 'heading',
                            props: {
                                level: 3,
                                content: 'Conversion Rate',
                                className: 'text-gray-800'
                            }
                        },
                        {
                            id: 'metric-value-3',
                            type: 'text',
                            props: {
                                content: '2.4%',
                                className: 'text-2xl font-bold text-orange-600'
                            }
                        }
                    ]
                }
            ]
        },
        metadata: {
            tags: ['analytics', 'metrics', 'dashboard', 'data'],
            estimatedComponents: 8,
            permissions: ['read', 'view_analytics']
        }
    },
    'admin-panel': {
        id: 'admin-panel',
        name: 'Admin Panel',
        description: 'Administrative interface with user management and system controls',
        category: 'admin',
        difficulty: 'advanced',
        components: {
            id: 'admin-panel',
            type: 'grid',
            props: {
                columns: 2,
                className: 'p-6 gap-6'
            },
            children: [
                {
                    id: 'admin-header',
                    type: 'card',
                    props: {
                        className: 'col-span-full bg-gradient-to-r from-red-600 to-orange-600 text-white p-6'
                    },
                    children: [
                        {
                            id: 'admin-title',
                            type: 'heading',
                            props: {
                                level: 1,
                                content: 'Admin Panel',
                                className: 'text-white'
                            }
                        },
                        {
                            id: 'admin-subtitle',
                            type: 'text',
                            props: {
                                content: 'System administration and user management',
                                className: 'text-red-100'
                            }
                        }
                    ]
                },
                {
                    id: 'user-management',
                    type: 'card',
                    permissions: ['admin'],
                    props: {
                        className: 'bg-white shadow-sm'
                    },
                    children: [
                        {
                            id: 'user-management-title',
                            type: 'heading',
                            props: {
                                level: 3,
                                content: 'User Management',
                                className: 'text-gray-800'
                            }
                        },
                        {
                            id: 'user-management-button',
                            type: 'button',
                            props: {
                                children: 'Manage Users',
                                className: 'bg-blue-500 text-white hover:bg-blue-600'
                            }
                        }
                    ]
                },
                {
                    id: 'system-settings',
                    type: 'card',
                    permissions: ['admin'],
                    props: {
                        className: 'bg-white shadow-sm'
                    },
                    children: [
                        {
                            id: 'system-settings-title',
                            type: 'heading',
                            props: {
                                level: 3,
                                content: 'System Settings',
                                className: 'text-gray-800'
                            }
                        },
                        {
                            id: 'system-settings-button',
                            type: 'button',
                            props: {
                                children: 'Configure System',
                                className: 'bg-red-500 text-white hover:bg-red-600'
                            }
                        }
                    ]
                }
            ]
        },
        metadata: {
            tags: ['admin', 'management', 'system', 'users'],
            estimatedComponents: 6,
            permissions: ['admin']
        }
    },
    'form-layout': {
        id: 'form-layout',
        name: 'Form Layout',
        description: 'Clean form layout with input fields and submission',
        category: 'forms',
        difficulty: 'beginner',
        components: {
            id: 'form-layout',
            type: 'grid',
            props: {
                columns: 1,
                className: 'p-6 max-w-2xl mx-auto'
            },
            children: [
                {
                    id: 'form-header',
                    type: 'card',
                    props: {
                        className: 'bg-blue-600 text-white p-4 mb-6'
                    },
                    children: [
                        {
                            id: 'form-title',
                            type: 'heading',
                            props: {
                                level: 2,
                                content: 'Contact Form',
                                className: 'text-white'
                            }
                        }
                    ]
                },
                {
                    id: 'form-content',
                    type: 'card',
                    props: {
                        className: 'bg-white shadow-sm p-6'
                    },
                    children: [
                        {
                            id: 'form-description',
                            type: 'text',
                            props: {
                                content: 'Please fill out the form below to contact us.',
                                className: 'text-gray-600 mb-4'
                            }
                        },
                        {
                            id: 'submit-button',
                            type: 'button',
                            props: {
                                children: 'Submit Form',
                                className: 'bg-blue-500 text-white hover:bg-blue-600'
                            }
                        }
                    ]
                }
            ]
        },
        metadata: {
            tags: ['form', 'contact', 'input', 'submission'],
            estimatedComponents: 5,
            permissions: ['read', 'write']
        }
    }
};

export const GET = withMiddleware(async (request: AuthenticatedRequest) => {
    try {
        const { searchParams } = new URL(request.url);
        const templateId = searchParams.get('id');
        const category = searchParams.get('category');
        const difficulty = searchParams.get('difficulty');
        const userRole = request.user?.role || 'user';

        if (templateId) {
            // Get specific template
            const template = manifestTemplates[templateId as keyof typeof manifestTemplates];
            if (!template) {
                return createErrorResponse('Template not found', 404);
            }

            // Check permissions
            if (template.metadata.permissions && !template.metadata.permissions.includes(userRole)) {
                return createErrorResponse('Access denied to this template', 403);
            }

            return createSuccessResponse(template, 'Template retrieved successfully');
        } else {
            // Get all templates with optional filtering
            let templates = Object.values(manifestTemplates);

            // Filter by category
            if (category) {
                templates = templates.filter(template => template.category === category);
            }

            // Filter by difficulty
            if (difficulty) {
                templates = templates.filter(template => template.metadata.difficulty === difficulty);
            }

            // Filter by permissions
            templates = templates.filter(template => {
                if (!template.metadata.permissions) return true;
                return template.metadata.permissions.includes(userRole) || template.metadata.permissions.includes('*');
            });

            // Return template summaries
            const templateSummaries = templates.map(template => ({
                id: template.id,
                name: template.name,
                description: template.description,
                category: template.category,
                difficulty: template.metadata.difficulty,
                tags: template.metadata.tags,
                estimatedComponents: template.metadata.estimatedComponents,
                permissions: template.metadata.permissions
            }));

            return createSuccessResponse(templateSummaries, 'Templates retrieved successfully');
        }
    } catch (error) {
        console.error('Error fetching templates:', error);
        return createErrorResponse('Failed to fetch templates', 500);
    }
});

export const POST = withMiddleware(async (request: AuthenticatedRequest) => {
    try {
        const body = await request.json();
        const { name, description, category, difficulty, components, tags, permissions } = body;
        const userId = request.user?.id || 'unknown';

        // Validation
        if (!name || !components) {
            return createErrorResponse('Name and components are required', 400);
        }

        if (!category || !difficulty) {
            return createErrorResponse('Category and difficulty are required', 400);
        }

        // Generate unique template ID
        const templateId = `template-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

        const newTemplate = {
            id: templateId,
            name,
            description: description || '',
            category,
            difficulty,
            components,
            metadata: {
                tags: tags || [],
                estimatedComponents: countComponents(components),
                permissions: permissions || ['read'],
                createdBy: userId,
                createdAt: new Date().toISOString()
            }
        };

        // In a real implementation, this would be stored in a database
        // For now, we'll just return the template
        return createSuccessResponse(newTemplate, 'Template created successfully', 201);
    } catch (error) {
        console.error('Error creating template:', error);
        return createErrorResponse('Failed to create template', 500);
    }
});

function countComponents(component: any): number {
    let count = 1;
    if (component.children && Array.isArray(component.children)) {
        component.children.forEach((child: any) => {
            count += countComponents(child);
        });
    }
    return count;
} 