import React, { useRef, useCallback } from 'react';
import { Button } from './ui/Button';
import { Modal } from './ui/Modal';
import Chart from './ui/Chart';
import Table from './ui/Table';
import Form from './ui/Form';

/**
 * Enhanced ManifestRenderer Component
 *
 * Supports advanced components including charts, tables, and forms.
 * Enhanced condition evaluation and performance optimizations.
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

export interface ManifestContext {
  user: {
    id: string;
    role: string;
    tenantId: string;
    permissions: string[];
  };
  tenant: {
    id: string;
    features: string[];
    settings: Record<string, any>;
  };
  debug: boolean;
}

export interface ManifestCondition {
  type: string;
  value: any;
  operator?: string;
}

export interface ManifestRendererProps {
  manifest: ManifestComponent;
  context: ManifestContext;
  onComponentRender?: (componentId: string, rendered: boolean) => void;
  onError?: (error: Error, componentId: string) => void;
  fallbackComponent?: React.ReactNode;
}

const ManifestRenderer: React.FC<ManifestRendererProps> = ({
  manifest,
  context,
  onComponentRender,
  onError,
  fallbackComponent,
}) => {
  const renderedComponents = useRef<Set<string>>(new Set());

  // Enhanced condition evaluation with complex logic
  const evaluateConditions = useCallback(
    (component: ManifestComponent): boolean => {
      if (!component.conditions || component.conditions.length === 0) {
        return true;
      }

      return component.conditions.every((condition) => {
        const { type, value, operator = 'equals' } = condition;

        switch (type) {
          case 'user_role':
            return evaluateOperator(context.user.role, value, operator);

          case 'user_permission':
            return evaluateOperator(context.user.permissions.includes(value), true, operator);

          case 'tenant_feature':
            return evaluateOperator(context.tenant.features.includes(value), true, operator);

          case 'tenant_setting':
            const settingValue = context.tenant.settings[value.key];
            return evaluateOperator(settingValue, value.value, operator);

          case 'user_id':
            return evaluateOperator(context.user.id, value, operator);

          case 'tenant_id':
            return evaluateOperator(context.tenant.id, value, operator);

          case 'debug_mode':
            return evaluateOperator(context.debug, value, operator);

          case 'complex_permission':
            // Support for complex permission combinations
            if (Array.isArray(value)) {
              return value.every((perm) => context.user.permissions.includes(perm));
            }
            return context.user.permissions.includes(value);

          case 'feature_gate':
            // Feature flag evaluation
            return context.tenant.features.includes(value);

          case 'time_based':
            // Time-based conditions (e.g., business hours)
            const now = new Date();
            const hour = now.getHours();
            return hour >= value.start && hour <= value.end;

          case 'custom_function':
            // Support for custom condition functions
            if (typeof value === 'function') {
              return value(context);
            }
            return false;

          default:
            console.warn(`Unknown condition type: ${type}`);
            return false;
        }
      });
    },
    [context]
  );

  // Enhanced operator evaluation
  const evaluateOperator = (left: any, right: any, operator: string): boolean => {
    switch (operator) {
      case 'equals':
        return left === right;
      case 'not_equals':
        return left !== right;
      case 'contains':
        return String(left).includes(String(right));
      case 'not_contains':
        return !String(left).includes(String(right));
      case 'greater_than':
        return Number(left) > Number(right);
      case 'less_than':
        return Number(left) < Number(right);
      case 'greater_than_or_equal':
        return Number(left) >= Number(right);
      case 'less_than_or_equal':
        return Number(left) <= Number(right);
      case 'starts_with':
        return String(left).startsWith(String(right));
      case 'ends_with':
        return String(left).endsWith(String(right));
      case 'regex':
        return new RegExp(right).test(String(left));
      case 'in':
        return Array.isArray(right) ? right.includes(left) : false;
      case 'not_in':
        return Array.isArray(right) ? !right.includes(left) : false;
      default:
        console.warn(`Unknown operator: ${operator}`);
        return false;
    }
  };

  // Enhanced permission checking
  const hasPermission = useCallback(
    (component: ManifestComponent): boolean => {
      if (!component.permissions || component.permissions.length === 0) {
        return true;
      }

      return component.permissions.some((permission) => {
        // Check if user has wildcard permission
        if (context.user.permissions.includes('*')) return true;
        return context.user.permissions.includes(permission);
      });
    },
    [context.user.permissions]
  );

  // Enhanced component rendering with new advanced components
  const renderComponent = useCallback(
    (component: ManifestComponent): React.ReactNode => {
      try {
        // Check permissions
        if (!hasPermission(component)) {
          if (context.debug) {
            return (
              <div className='p-4 border border-yellow-300 bg-yellow-50 rounded-md'>
                <p className='text-yellow-800 text-sm'>
                  🔒 Permission denied for component: {component.id}
                </p>
                <p className='text-yellow-600 text-xs mt-1'>
                  Required: {component.permissions?.join(', ')}
                </p>
              </div>
            );
          }
          return null;
        }

        // Check conditions
        if (!evaluateConditions(component)) {
          if (context.debug) {
            return (
              <div className='p-4 border border-blue-300 bg-blue-50 rounded-md'>
                <p className='text-blue-800 text-sm'>
                  ⚙️ Condition not met for component: {component.id}
                </p>
                <p className='text-blue-600 text-xs mt-1'>
                  Conditions: {JSON.stringify(component.conditions)}
                </p>
              </div>
            );
          }
          return null;
        }

        // Notify component render
        const componentKey = `${component.id}-${component.type}`;
        if (!renderedComponents.current.has(componentKey)) {
          renderedComponents.current.add(componentKey);
          onComponentRender?.(component.id, true);
        }

        // Render based on component type
        switch (component.type) {
          case 'button':
            return (
              <Button
                {...component.props}
                onClick={(e) => {
                  component.props?.onClick?.(e);
                  if (context.debug) {
                    console.log('Button clicked:', component.id);
                  }
                }}
              />
            );

          case 'text':
            return (
              <div className={component.props?.className || ''}>
                {component.props?.content || ''}
              </div>
            );

          case 'heading':
            const HeadingTag = `h${component.props?.level || 1}` as keyof JSX.IntrinsicElements;
            return (
              <HeadingTag className={component.props?.className || ''}>
                {component.props?.content || ''}
              </HeadingTag>
            );

          case 'card':
            return (
              <div
                className={`bg-white rounded-lg shadow-sm border ${component.props?.className || ''}`}
              >
                {component.children?.map((child, index) => (
                  <div key={child.id || index}>{renderComponent(child)}</div>
                ))}
              </div>
            );

          case 'grid':
            const columns = component.props?.columns || 1;
            return (
              <div
                className={`grid gap-4 ${component.props?.className || ''}`}
                style={{
                  gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
                }}
              >
                {component.children?.map((child, index) => (
                  <div key={child.id || index}>{renderComponent(child)}</div>
                ))}
              </div>
            );

          case 'modal':
            return (
              <Modal
                isOpen={component.props?.isOpen || false}
                onClose={component.props?.onClose}
                title={component.props?.title}
              >
                {component.children?.map((child, index) => (
                  <div key={child.id || index}>{renderComponent(child)}</div>
                ))}
              </Modal>
            );

          // Advanced Components
          case 'chart':
            return (
              <Chart
                type={component.props?.type || 'line'}
                data={component.props?.data}
                title={component.props?.title}
                height={component.props?.height}
                width={component.props?.width}
                options={component.props?.options}
                className={component.props?.className}
                onDataPointClick={component.props?.onDataPointClick}
              />
            );

          case 'table':
            return (
              <Table
                columns={component.props?.columns || []}
                data={component.props?.data || []}
                title={component.props?.title}
                sortable={component.props?.sortable}
                filterable={component.props?.filterable}
                pagination={component.props?.pagination}
                selectable={component.props?.selectable}
                pageSize={component.props?.pageSize}
                className={component.props?.className}
                onRowClick={component.props?.onRowClick}
                onSelectionChange={component.props?.onSelectionChange}
                onSort={component.props?.onSort}
                onFilter={component.props?.onFilter}
              />
            );

          case 'form':
            return (
              <Form
                fields={component.props?.fields || []}
                title={component.props?.title}
                submitText={component.props?.submitText}
                cancelText={component.props?.cancelText}
                className={component.props?.className}
                onSubmit={component.props?.onSubmit}
                onCancel={component.props?.onCancel}
                initialData={component.props?.initialData}
                loading={component.props?.loading}
                showCancel={component.props?.showCancel}
              />
            );

          default:
            if (context.debug) {
              return (
                <div className='p-4 border border-gray-300 bg-gray-50 rounded-md'>
                  <p className='text-gray-800 text-sm'>
                    ❓ Unknown component type: {component.type}
                  </p>
                  <p className='text-gray-600 text-xs mt-1'>Component ID: {component.id}</p>
                </div>
              );
            }
            return null;
        }
      } catch (error) {
        const renderError = error instanceof Error ? error : new Error('Unknown render error');
        onError?.(renderError, component.id);

        if (context.debug) {
          return (
            <div className='p-4 border border-red-300 bg-red-50 rounded-md'>
              <p className='text-red-800 text-sm'>❌ Render error in component: {component.id}</p>
              <p className='text-red-600 text-xs mt-1'>{renderError.message}</p>
            </div>
          );
        }
        return fallbackComponent || null;
      }
    },
    [context, hasPermission, evaluateConditions, onComponentRender, onError, fallbackComponent]
  );

  // Debug information
  if (context.debug) {
    console.log('📊 Debug Info: Component rendered successfully', {
      componentId: manifest.id,
      componentType: manifest.type,
      userRole: context.user.role,
      userPermissions: context.user.permissions,
      tenantFeatures: context.tenant.features,
    });
  }

  return <>{renderComponent(manifest)}</>;
};

export default ManifestRenderer;
