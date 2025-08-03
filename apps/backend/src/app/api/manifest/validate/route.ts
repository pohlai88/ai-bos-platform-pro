import { NextRequest, NextResponse } from 'next/server';
import { requireAuth, AuthenticatedRequest } from '../../../../middleware/auth';
import { standardRateLimit } from '../../../../middleware/rateLimit';
import { cors } from '../../../../middleware/cors';
import { createSuccessResponse, createErrorResponse } from '../../../../lib/validation';

/**
 * Manifest Validation API
 * 
 * Validates manifest structure, components, and permissions
 * - POST: Validate manifest structure and components
 */

const withMiddleware = (handler: (req: AuthenticatedRequest) => Promise<NextResponse>) => {
    return cors(standardRateLimit(requireAuth(handler)));
};

// Valid component types
const VALID_COMPONENT_TYPES = [
    'button', 'text', 'heading', 'card', 'grid', 'modal'
];

// Valid layout types
const VALID_LAYOUT_TYPES = [
    'default', 'compact', 'expanded', 'analytics'
];

// Valid permission types
const VALID_PERMISSIONS = [
    'read', 'write', 'admin', 'delete', 'manage_users', 'manage_tenants',
    'manage_team', 'view_analytics', 'create_content', '*'
];

interface ValidationResult {
    isValid: boolean;
    errors: string[];
    warnings: string[];
    suggestions: string[];
}

function validateComponent(component: any, path: string = ''): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];
    const suggestions: string[] = [];

    // Check required fields
    if (!component.id) {
        errors.push(`${path}: Component missing required 'id' field`);
    }

    if (!component.type) {
        errors.push(`${path}: Component missing required 'type' field`);
    } else if (!VALID_COMPONENT_TYPES.includes(component.type)) {
        errors.push(`${path}: Invalid component type '${component.type}'. Valid types: ${VALID_COMPONENT_TYPES.join(', ')}`);
    }

    // Validate props
    if (component.props) {
        if (typeof component.props !== 'object') {
            errors.push(`${path}: Props must be an object`);
        }
    }

    // Validate permissions
    if (component.permissions) {
        if (!Array.isArray(component.permissions)) {
            errors.push(`${path}: Permissions must be an array`);
        } else {
            component.permissions.forEach((permission: string) => {
                if (!VALID_PERMISSIONS.includes(permission)) {
                    warnings.push(`${path}: Unknown permission '${permission}'. Valid permissions: ${VALID_PERMISSIONS.join(', ')}`);
                }
            });
        }
    }

    // Validate conditions
    if (component.conditions) {
        if (!Array.isArray(component.conditions)) {
            errors.push(`${path}: Conditions must be an array`);
        } else {
            component.conditions.forEach((condition: any, index: number) => {
                if (!condition.type) {
                    errors.push(`${path}.conditions[${index}]: Condition missing 'type' field`);
                }
                if (!condition.value) {
                    errors.push(`${path}.conditions[${index}]: Condition missing 'value' field`);
                }
                if (condition.operator && !['equals', 'not_equals', 'contains', 'not_contains', 'greater_than', 'less_than'].includes(condition.operator)) {
                    warnings.push(`${path}.conditions[${index}]: Unknown operator '${condition.operator}'`);
                }
            });
        }
    }

    // Validate children recursively
    if (component.children) {
        if (!Array.isArray(component.children)) {
            errors.push(`${path}: Children must be an array`);
        } else {
            component.children.forEach((child: any, index: number) => {
                const childPath = path ? `${path}.children[${index}]` : `children[${index}]`;
                const childValidation = validateComponent(child, childPath);
                errors.push(...childValidation.errors);
                warnings.push(...childValidation.warnings);
                suggestions.push(...childValidation.suggestions);
            });
        }
    }

    // Component-specific validations
    if (component.type === 'button') {
        if (component.props?.onClick && typeof component.props.onClick !== 'function') {
            warnings.push(`${path}: Button onClick should be a function (will be ignored in manifest)`);
        }
    }

    if (component.type === 'modal') {
        if (component.props?.isOpen === undefined) {
            warnings.push(`${path}: Modal should have isOpen prop for proper rendering`);
        }
    }

    if (component.type === 'grid') {
        if (component.props?.columns && (typeof component.props.columns !== 'number' || component.props.columns < 1)) {
            errors.push(`${path}: Grid columns must be a positive number`);
        }
    }

    return { isValid: errors.length === 0, errors, warnings, suggestions };
}

function validateManifest(manifest: any): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];
    const suggestions: string[] = [];

    // Check required top-level fields
    if (!manifest.id) {
        errors.push('Manifest missing required "id" field');
    }

    if (!manifest.name) {
        errors.push('Manifest missing required "name" field');
    }

    if (!manifest.components) {
        errors.push('Manifest missing required "components" field');
    } else {
        const componentValidation = validateComponent(manifest.components, 'components');
        errors.push(...componentValidation.errors);
        warnings.push(...componentValidation.warnings);
        suggestions.push(...componentValidation.suggestions);
    }

    // Validate layout
    if (manifest.layout && !VALID_LAYOUT_TYPES.includes(manifest.layout)) {
        errors.push(`Invalid layout type '${manifest.layout}'. Valid layouts: ${VALID_LAYOUT_TYPES.join(', ')}`);
    }

    // Validate permissions
    if (manifest.permissions) {
        if (!Array.isArray(manifest.permissions)) {
            errors.push('Permissions must be an array');
        } else {
            manifest.permissions.forEach((permission: string) => {
                if (!VALID_PERMISSIONS.includes(permission)) {
                    warnings.push(`Unknown permission '${permission}'. Valid permissions: ${VALID_PERMISSIONS.join(', ')}`);
                }
            });
        }
    }

    // Validate version
    if (manifest.version) {
        if (!/^\d+\.\d+\.\d+$/.test(manifest.version)) {
            warnings.push('Version should follow semantic versioning (e.g., "1.0.0")');
        }
    } else {
        suggestions.push('Consider adding a version field for manifest tracking');
    }

    // Validate tenant isolation
    if (!manifest.tenantId) {
        warnings.push('Consider adding tenantId for proper multi-tenant isolation');
    }

    // Performance suggestions
    if (manifest.components) {
        const componentCount = countComponents(manifest.components);
        if (componentCount > 50) {
            warnings.push(`Large manifest with ${componentCount} components. Consider breaking into smaller manifests for better performance.`);
        }
    }

    return { isValid: errors.length === 0, errors, warnings, suggestions };
}

function countComponents(component: any): number {
    let count = 1;
    if (component.children && Array.isArray(component.children)) {
        component.children.forEach((child: any) => {
            count += countComponents(child);
        });
    }
    return count;
}

export const POST = withMiddleware(async (request: AuthenticatedRequest) => {
    try {
        const body = await request.json();
        const { manifest } = body;

        if (!manifest) {
            return createErrorResponse('Manifest is required in request body', 400);
        }

        const validation = validateManifest(manifest);

        const response = {
            isValid: validation.isValid,
            errors: validation.errors,
            warnings: validation.warnings,
            suggestions: validation.suggestions,
            summary: {
                totalErrors: validation.errors.length,
                totalWarnings: validation.warnings.length,
                totalSuggestions: validation.suggestions.length,
                componentCount: manifest.components ? countComponents(manifest.components) : 0
            }
        };

        if (validation.isValid) {
            return createSuccessResponse(response, 'Manifest validation completed successfully');
        } else {
            return createErrorResponse('Manifest validation failed', 400, response);
        }
    } catch (error) {
        console.error('Error validating manifest:', error);
        return createErrorResponse('Failed to validate manifest', 500);
    }
}); 