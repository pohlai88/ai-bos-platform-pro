import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { manifestApi, Manifest, ManifestTemplate, ValidationResult } from './manifest';

/**
 * Manifest API Client Tests
 *
 * Comprehensive test suite for the manifest API client functionality.
 * Tests CRUD operations, validation, templates, and error handling.
 */

// Mock fetch globally
global.fetch = vi.fn();

describe('ManifestApiClient', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    afterEach(() => {
        vi.resetAllMocks();
    });

    describe('Dashboard Manifests', () => {
        it('should get all manifests successfully', async () => {
            const mockManifests: Manifest[] = [
                {
                    id: 'manifest-1',
                    name: 'Test Manifest',
                    description: 'Test description',
                    version: '1.0.0',
                    layout: 'default',
                    components: {
                        id: 'test-component',
                        type: 'text',
                        props: { content: 'Test content' }
                    },
                    permissions: ['read'],
                    tenantId: 'tenant-1',
                    createdBy: 'user-1',
                    createdAt: '2024-01-01T00:00:00Z',
                    updatedAt: '2024-01-01T00:00:00Z'
                }
            ];

            const mockResponse = {
                success: true,
                data: mockManifests,
                message: 'Manifests retrieved successfully'
            };

            (fetch as any).mockResolvedValueOnce({
                ok: true,
                json: async () => mockResponse
            });

            const result = await manifestApi.getManifests();

            expect(result.success).toBe(true);
            expect(result.data).toEqual(mockManifests);
            expect(result.message).toBe('Manifests retrieved successfully');
            expect(fetch).toHaveBeenCalledWith('/api/manifest/dashboards', {
                headers: { 'Content-Type': 'application/json' }
            });
        });

        it('should get specific manifest by ID', async () => {
            const mockManifest: Manifest = {
                id: 'manifest-1',
                name: 'Test Manifest',
                components: {
                    id: 'test-component',
                    type: 'text',
                    props: { content: 'Test content' }
                }
            };

            const mockResponse = {
                success: true,
                data: mockManifest,
                message: 'Manifest retrieved successfully'
            };

            (fetch as any).mockResolvedValueOnce({
                ok: true,
                json: async () => mockResponse
            });

            const result = await manifestApi.getManifest('manifest-1');

            expect(result.success).toBe(true);
            expect(result.data).toEqual(mockManifest);
            expect(fetch).toHaveBeenCalledWith('/api/manifest/dashboards?id=manifest-1', {
                headers: { 'Content-Type': 'application/json' }
            });
        });

        it('should create new manifest successfully', async () => {
            const newManifest = {
                name: 'New Manifest',
                description: 'New description',
                layout: 'default',
                components: {
                    id: 'new-component',
                    type: 'text',
                    props: { content: 'New content' }
                },
                permissions: ['read']
            };

            const createdManifest: Manifest = {
                ...newManifest,
                id: 'manifest-2',
                version: '1.0.0',
                tenantId: 'tenant-1',
                createdBy: 'user-1',
                createdAt: '2024-01-01T00:00:00Z',
                updatedAt: '2024-01-01T00:00:00Z'
            };

            const mockResponse = {
                success: true,
                data: createdManifest,
                message: 'Manifest created successfully'
            };

            (fetch as any).mockResolvedValueOnce({
                ok: true,
                json: async () => mockResponse
            });

            const result = await manifestApi.createManifest(newManifest);

            expect(result.success).toBe(true);
            expect(result.data).toEqual(createdManifest);
            expect(fetch).toHaveBeenCalledWith('/api/manifest/dashboards', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newManifest)
            });
        });

        it('should update manifest successfully', async () => {
            const updates = {
                name: 'Updated Manifest',
                description: 'Updated description'
            };

            const updatedManifest: Manifest = {
                id: 'manifest-1',
                name: 'Updated Manifest',
                description: 'Updated description',
                components: {
                    id: 'test-component',
                    type: 'text',
                    props: { content: 'Test content' }
                }
            };

            const mockResponse = {
                success: true,
                data: updatedManifest,
                message: 'Manifest updated successfully'
            };

            (fetch as any).mockResolvedValueOnce({
                ok: true,
                json: async () => mockResponse
            });

            const result = await manifestApi.updateManifest('manifest-1', updates);

            expect(result.success).toBe(true);
            expect(result.data).toEqual(updatedManifest);
            expect(fetch).toHaveBeenCalledWith('/api/manifest/dashboards?id=manifest-1', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(updates)
            });
        });

        it('should delete manifest successfully', async () => {
            const mockResponse = {
                success: true,
                data: { id: 'manifest-1' },
                message: 'Manifest deleted successfully'
            };

            (fetch as any).mockResolvedValueOnce({
                ok: true,
                json: async () => mockResponse
            });

            const result = await manifestApi.deleteManifest('manifest-1');

            expect(result.success).toBe(true);
            expect(result.data).toEqual({ id: 'manifest-1' });
            expect(fetch).toHaveBeenCalledWith('/api/manifest/dashboards?id=manifest-1', {
                method: 'DELETE',
                headers: { 'Content-Type': 'application/json' }
            });
        });

        it('should handle API errors gracefully', async () => {
            const mockResponse = {
                success: false,
                message: 'Manifest not found',
                error: 'NOT_FOUND'
            };

            (fetch as any).mockResolvedValueOnce({
                ok: false,
                json: async () => mockResponse
            });

            const result = await manifestApi.getManifest('nonexistent');

            expect(result.success).toBe(false);
            expect(result.message).toBe('Manifest not found');
            expect(result.error).toBe('NOT_FOUND');
        });

        it('should handle network errors', async () => {
            (fetch as any).mockRejectedValueOnce(new Error('Network error'));

            const result = await manifestApi.getManifests();

            expect(result.success).toBe(false);
            expect(result.message).toBe('Network error');
            expect(result.error).toBe('Network error');
        });
    });

    describe('Manifest Validation', () => {
        it('should validate manifest successfully', async () => {
            const manifest: Manifest = {
                id: 'test-manifest',
                name: 'Test Manifest',
                components: {
                    id: 'test-component',
                    type: 'text',
                    props: { content: 'Test content' }
                }
            };

            const validationResult: ValidationResult = {
                isValid: true,
                errors: [],
                warnings: [],
                suggestions: [],
                summary: {
                    totalErrors: 0,
                    totalWarnings: 0,
                    totalSuggestions: 0,
                    componentCount: 1
                }
            };

            const mockResponse = {
                success: true,
                data: validationResult,
                message: 'Manifest validation completed successfully'
            };

            (fetch as any).mockResolvedValueOnce({
                ok: true,
                json: async () => mockResponse
            });

            const result = await manifestApi.validateManifest(manifest);

            expect(result.success).toBe(true);
            expect(result.data).toEqual(validationResult);
            expect(fetch).toHaveBeenCalledWith('/api/manifest/validate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ manifest })
            });
        });

        it('should handle validation errors', async () => {
            const manifest: Manifest = {
                id: 'invalid-manifest',
                name: 'Invalid Manifest',
                components: {
                    id: 'invalid-component',
                    type: 'invalid-type',
                    props: {}
                }
            };

            const validationResult: ValidationResult = {
                isValid: false,
                errors: ['Invalid component type'],
                warnings: [],
                suggestions: [],
                summary: {
                    totalErrors: 1,
                    totalWarnings: 0,
                    totalSuggestions: 0,
                    componentCount: 1
                }
            };

            const mockResponse = {
                success: false,
                message: 'Manifest validation failed',
                details: validationResult
            };

            (fetch as any).mockResolvedValueOnce({
                ok: false,
                json: async () => mockResponse
            });

            const result = await manifestApi.validateManifest(manifest);

            expect(result.success).toBe(false);
            expect(result.details).toEqual(validationResult);
        });
    });

    describe('Manifest Templates', () => {
        it('should get all templates successfully', async () => {
            const mockTemplates: ManifestTemplate[] = [
                {
                    id: 'template-1',
                    name: 'Basic Dashboard',
                    description: 'Simple dashboard template',
                    category: 'dashboard',
                    difficulty: 'beginner',
                    components: {
                        id: 'basic-dashboard',
                        type: 'grid',
                        props: { columns: 2 },
                        children: []
                    },
                    metadata: {
                        tags: ['dashboard', 'basic'],
                        estimatedComponents: 4,
                        permissions: ['read']
                    }
                }
            ];

            const mockResponse = {
                success: true,
                data: mockTemplates,
                message: 'Templates retrieved successfully'
            };

            (fetch as any).mockResolvedValueOnce({
                ok: true,
                json: async () => mockResponse
            });

            const result = await manifestApi.getTemplates();

            expect(result.success).toBe(true);
            expect(result.data).toEqual(mockTemplates);
            expect(fetch).toHaveBeenCalledWith('/api/manifest/templates', {
                headers: { 'Content-Type': 'application/json' }
            });
        });

        it('should get templates with filters', async () => {
            const mockResponse = {
                success: true,
                data: [],
                message: 'Templates retrieved successfully'
            };

            (fetch as any).mockResolvedValueOnce({
                ok: true,
                json: async () => mockResponse
            });

            await manifestApi.getTemplates({
                category: 'dashboard',
                difficulty: 'beginner'
            });

            expect(fetch).toHaveBeenCalledWith('/api/manifest/templates?category=dashboard&difficulty=beginner', {
                headers: { 'Content-Type': 'application/json' }
            });
        });

        it('should get specific template by ID', async () => {
            const mockTemplate: ManifestTemplate = {
                id: 'template-1',
                name: 'Basic Dashboard',
                description: 'Simple dashboard template',
                category: 'dashboard',
                difficulty: 'beginner',
                components: {
                    id: 'basic-dashboard',
                    type: 'grid',
                    props: { columns: 2 },
                    children: []
                },
                metadata: {
                    tags: ['dashboard', 'basic'],
                    estimatedComponents: 4,
                    permissions: ['read']
                }
            };

            const mockResponse = {
                success: true,
                data: mockTemplate,
                message: 'Template retrieved successfully'
            };

            (fetch as any).mockResolvedValueOnce({
                ok: true,
                json: async () => mockResponse
            });

            const result = await manifestApi.getTemplate('template-1');

            expect(result.success).toBe(true);
            expect(result.data).toEqual(mockTemplate);
            expect(fetch).toHaveBeenCalledWith('/api/manifest/templates?id=template-1', {
                headers: { 'Content-Type': 'application/json' }
            });
        });

        it('should create custom template successfully', async () => {
            const newTemplate = {
                name: 'Custom Template',
                description: 'Custom template description',
                category: 'custom',
                difficulty: 'intermediate',
                components: {
                    id: 'custom-component',
                    type: 'text',
                    props: { content: 'Custom content' }
                },
                metadata: {
                    tags: ['custom'],
                    estimatedComponents: 1,
                    permissions: ['read']
                }
            };

            const createdTemplate: ManifestTemplate = {
                ...newTemplate,
                id: 'template-2',
                metadata: {
                    ...newTemplate.metadata,
                    createdAt: '2024-01-01T00:00:00Z'
                }
            };

            const mockResponse = {
                success: true,
                data: createdTemplate,
                message: 'Template created successfully'
            };

            (fetch as any).mockResolvedValueOnce({
                ok: true,
                json: async () => mockResponse
            });

            const result = await manifestApi.createTemplate(newTemplate);

            expect(result.success).toBe(true);
            expect(result.data).toEqual(createdTemplate);
            expect(fetch).toHaveBeenCalledWith('/api/manifest/templates', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newTemplate)
            });
        });
    });

    describe('Utility Methods', () => {
        it('should convert template to manifest', () => {
            const template: ManifestTemplate = {
                id: 'template-1',
                name: 'Basic Dashboard',
                description: 'Simple dashboard template',
                category: 'dashboard',
                difficulty: 'beginner',
                components: {
                    id: 'basic-dashboard',
                    type: 'grid',
                    props: { columns: 2 },
                    children: []
                },
                metadata: {
                    tags: ['dashboard', 'basic'],
                    estimatedComponents: 4,
                    permissions: ['read']
                }
            };

            const manifest = manifestApi.templateToManifest(template, {
                name: 'Custom Dashboard',
                layout: 'expanded'
            });

            expect(manifest.id).toMatch(/^manifest-\d+-/);
            expect(manifest.name).toBe('Custom Dashboard');
            expect(manifest.layout).toBe('expanded');
            expect(manifest.components).toEqual(template.components);
            expect(manifest.permissions).toEqual(template.metadata.permissions);
        });

        it('should clone manifest', () => {
            const originalManifest: Manifest = {
                id: 'manifest-1',
                name: 'Original Manifest',
                description: 'Original description',
                components: {
                    id: 'test-component',
                    type: 'text',
                    props: { content: 'Test content' }
                }
            };

            const clonedManifest = manifestApi.cloneManifest(originalManifest, 'Cloned Manifest');

            expect(clonedManifest.id).toMatch(/^manifest-\d+-/);
            expect(clonedManifest.name).toBe('Cloned Manifest');
            expect(clonedManifest.components).toEqual(originalManifest.components);
            expect(clonedManifest.createdAt).toBeDefined();
            expect(clonedManifest.updatedAt).toBeDefined();
        });

        it('should validate manifest locally', () => {
            const validManifest: Manifest = {
                id: 'test-manifest',
                name: 'Test Manifest',
                version: '1.0.0',
                layout: 'default',
                components: {
                    id: 'test-component',
                    type: 'text',
                    props: { content: 'Test content' }
                }
            };

            const result = manifestApi.validateManifestLocally(validManifest);

            expect(result.isValid).toBe(true);
            expect(result.errors).toHaveLength(0);
            expect(result.summary.componentCount).toBe(1);
        });

        it('should detect validation errors locally', () => {
            const invalidManifest: Manifest = {
                id: '',
                name: '',
                layout: 'invalid-layout',
                components: {
                    id: 'test-component',
                    type: 'text',
                    props: { content: 'Test content' }
                }
            };

            const result = manifestApi.validateManifestLocally(invalidManifest);

            expect(result.isValid).toBe(false);
            expect(result.errors.length).toBeGreaterThan(0);
            expect(result.errors).toContain('Manifest missing required "id" field');
            expect(result.errors).toContain('Manifest missing required "name" field');
            expect(result.errors).toContain('Invalid layout type \'invalid-layout\'. Valid layouts: default, compact, expanded, analytics');
        });

        it('should count components correctly', () => {
            const manifest: Manifest = {
                id: 'test-manifest',
                name: 'Test Manifest',
                components: {
                    id: 'root',
                    type: 'grid',
                    children: [
                        {
                            id: 'child-1',
                            type: 'text',
                            children: [
                                {
                                    id: 'grandchild-1',
                                    type: 'text'
                                }
                            ]
                        },
                        {
                            id: 'child-2',
                            type: 'text'
                        }
                    ]
                }
            };

            const result = manifestApi.validateManifestLocally(manifest);

            expect(result.summary.componentCount).toBe(4); // root + child-1 + grandchild-1 + child-2
        });
    });

    describe('Error Handling', () => {
        it('should handle malformed JSON responses', async () => {
            (fetch as any).mockResolvedValueOnce({
                ok: true,
                json: async () => {
                    throw new Error('Invalid JSON');
                }
            });

            const result = await manifestApi.getManifests();

            expect(result.success).toBe(false);
            expect(result.message).toBe('Network error');
        });

        it('should handle timeout scenarios', async () => {
            (fetch as any).mockImplementationOnce(() =>
                new Promise((_, reject) =>
                    setTimeout(() => reject(new Error('Timeout')), 100)
                )
            );

            const result = await manifestApi.getManifests();

            expect(result.success).toBe(false);
            expect(result.message).toBe('Network error');
        });

        it('should handle different error response formats', async () => {
            const mockResponse = {
                error: 'Custom error message',
                details: { field: 'test' }
            };

            (fetch as any).mockResolvedValueOnce({
                ok: false,
                json: async () => mockResponse
            });

            const result = await manifestApi.getManifests();

            expect(result.success).toBe(false);
            expect(result.message).toBe('Request failed');
            expect(result.error).toBe('Custom error message');
            expect(result.details).toEqual({ field: 'test' });
        });
    });
});
