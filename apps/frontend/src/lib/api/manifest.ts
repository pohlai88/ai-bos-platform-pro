/**
 * Manifest API Client
 *
 * Frontend client for interacting with the manifest API endpoints.
 * Provides methods for CRUD operations, validation, and template management.
 */

export interface ManifestComponent {
    id: string;
    type: string;
    props?: Record<string, any>;
    children?: ManifestComponent[];
    permissions?: string[];
    conditions?: Array<{
        type: string;
        value: any;
        operator?: string;
    }>;
}

export interface Manifest {
    id: string;
    name: string;
    description?: string;
    version?: string;
    layout?: string;
    components: ManifestComponent;
    permissions?: string[];
    tenantId?: string;
    createdBy?: string;
    createdAt?: string;
    updatedAt?: string;
}

export interface ManifestTemplate {
    id: string;
    name: string;
    description: string;
    category: string;
    difficulty: string;
    components: ManifestComponent;
    metadata: {
        tags: string[];
        estimatedComponents: number;
        permissions: string[];
        createdBy?: string;
        createdAt?: string;
    };
}

export interface ValidationResult {
    isValid: boolean;
    errors: string[];
    warnings: string[];
    suggestions: string[];
    summary: {
        totalErrors: number;
        totalWarnings: number;
        totalSuggestions: number;
        componentCount: number;
    };
}

export interface ApiResponse<T> {
    success: boolean;
    data?: T;
    message: string;
    error?: string;
    details?: any;
}

class ManifestApiClient {
    private baseUrl: string;

    constructor(baseUrl: string = '/api/manifest') {
        this.baseUrl = baseUrl;
    }

    /**
     * Generic API request method
     */
    private async request<T>(
        endpoint: string,
        options: RequestInit = {}
    ): Promise<ApiResponse<T>> {
        try {
            const url = `${this.baseUrl}${endpoint}`;
            const response = await fetch(url, {
                headers: {
                    'Content-Type': 'application/json',
                    ...options.headers,
                },
                ...options,
            });

            const data = await response.json();

            if (!response.ok) {
                return {
                    success: false,
                    message: data.message || 'Request failed',
                    error: data.error,
                    details: data.details,
                };
            }

            return {
                success: true,
                data: data.data,
                message: data.message,
            };
        } catch (error) {
            console.error('API request failed:', error);
            return {
                success: false,
                message: 'Network error',
                error: error instanceof Error ? error.message : 'Unknown error',
            };
        }
    }

    /**
     * Dashboard Manifests
     */

    // Get all manifests for the current user/tenant
    async getManifests(): Promise<ApiResponse<Manifest[]>> {
        return this.request<Manifest[]>('/dashboards');
    }

    // Get a specific manifest by ID
    async getManifest(id: string): Promise<ApiResponse<Manifest>> {
        return this.request<Manifest>(`/dashboards?id=${encodeURIComponent(id)}`);
    }

    // Create a new manifest
    async createManifest(manifest: Omit<Manifest, 'id' | 'createdAt' | 'updatedAt'>): Promise<ApiResponse<Manifest>> {
        return this.request<Manifest>('/dashboards', {
            method: 'POST',
            body: JSON.stringify(manifest),
        });
    }

    // Update an existing manifest
    async updateManifest(id: string, updates: Partial<Manifest>): Promise<ApiResponse<Manifest>> {
        return this.request<Manifest>(`/dashboards?id=${encodeURIComponent(id)}`, {
            method: 'PUT',
            body: JSON.stringify(updates),
        });
    }

    // Delete a manifest
    async deleteManifest(id: string): Promise<ApiResponse<{ id: string }>> {
        return this.request<{ id: string }>(`/dashboards?id=${encodeURIComponent(id)}`, {
            method: 'DELETE',
        });
    }

    /**
     * Manifest Validation
     */

    // Validate a manifest structure
    async validateManifest(manifest: Manifest): Promise<ApiResponse<ValidationResult>> {
        return this.request<ValidationResult>('/validate', {
            method: 'POST',
            body: JSON.stringify({ manifest }),
        });
    }

    /**
     * Manifest Templates
     */

    // Get all available templates
    async getTemplates(filters?: {
        category?: string;
        difficulty?: string;
    }): Promise<ApiResponse<ManifestTemplate[]>> {
        const params = new URLSearchParams();
        if (filters?.category) params.append('category', filters.category);
        if (filters?.difficulty) params.append('difficulty', filters.difficulty);

        const queryString = params.toString();
        const endpoint = queryString ? `/templates?${queryString}` : '/templates';

        return this.request<ManifestTemplate[]>(endpoint);
    }

    // Get a specific template by ID
    async getTemplate(id: string): Promise<ApiResponse<ManifestTemplate>> {
        return this.request<ManifestTemplate>(`/templates?id=${encodeURIComponent(id)}`);
    }

    // Create a custom template
    async createTemplate(template: Omit<ManifestTemplate, 'id' | 'metadata'> & {
        metadata: Omit<ManifestTemplate['metadata'], 'createdAt'>;
    }): Promise<ApiResponse<ManifestTemplate>> {
        return this.request<ManifestTemplate>('/templates', {
            method: 'POST',
            body: JSON.stringify(template),
        });
    }

    /**
     * Utility Methods
     */

    // Convert a template to a manifest
    templateToManifest(template: ManifestTemplate, customizations?: Partial<Manifest>): Manifest {
        return {
            id: `manifest-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            name: template.name,
            description: template.description,
            version: '1.0.0',
            layout: 'default',
            components: template.components,
            permissions: template.metadata.permissions,
            ...customizations,
        };
    }

    // Clone an existing manifest
    cloneManifest(manifest: Manifest, newName?: string): Manifest {
        return {
            ...manifest,
            id: `manifest-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            name: newName || `${manifest.name} (Copy)`,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
        };
    }

    // Validate manifest structure locally (without API call)
    validateManifestLocally(manifest: Manifest): ValidationResult {
        const errors: string[] = [];
        const warnings: string[] = [];
        const suggestions: string[] = [];

        // Basic validation
        if (!manifest.id) errors.push('Manifest missing required "id" field');
        if (!manifest.name) errors.push('Manifest missing required "name" field');
        if (!manifest.components) errors.push('Manifest missing required "components" field');

        // Version validation
        if (manifest.version && !/^\d+\.\d+\.\d+$/.test(manifest.version)) {
            warnings.push('Version should follow semantic versioning (e.g., "1.0.0")');
        }

        // Layout validation
        const validLayouts = ['default', 'compact', 'expanded', 'analytics'];
        if (manifest.layout && !validLayouts.includes(manifest.layout)) {
            errors.push(`Invalid layout type '${manifest.layout}'. Valid layouts: ${validLayouts.join(', ')}`);
        }

        // Component count
        const componentCount = this.countComponents(manifest.components);
        if (componentCount > 50) {
            warnings.push(`Large manifest with ${componentCount} components. Consider breaking into smaller manifests.`);
        }

        return {
            isValid: errors.length === 0,
            errors,
            warnings,
            suggestions,
            summary: {
                totalErrors: errors.length,
                totalWarnings: warnings.length,
                totalSuggestions: suggestions.length,
                componentCount,
            },
        };
    }

    private countComponents(component: ManifestComponent): number {
        let count = 1;
        if (component.children && Array.isArray(component.children)) {
            component.children.forEach((child) => {
                count += this.countComponents(child);
            });
        }
        return count;
    }
}

// Export singleton instance
export const manifestApi = new ManifestApiClient();

// Export types for external use
export type { Manifest, ManifestComponent, ManifestTemplate, ValidationResult, ApiResponse };
