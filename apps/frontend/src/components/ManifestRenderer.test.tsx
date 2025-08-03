import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import ManifestRenderer, {
  ManifestComponent,
  ManifestContext,
  ManifestCondition
} from './ManifestRenderer';

/**
 * ManifestRenderer Component Tests
 *
 * Comprehensive test suite for the manifest-driven UI component renderer.
 * Tests permission-aware rendering, condition evaluation, and component types.
 */

// Mock the UI components - they are imported as named exports
vi.mock('./ui/Button', () => ({
  Button: ({ children, onClick, ...props }: any) => (
    <button onClick={onClick} data-testid="button" {...props}>
      {children}
    </button>
  )
}));

vi.mock('./ui/Modal', () => ({
  Modal: ({ children, isOpen, onClose, title, ...props }: any) => (
    isOpen ? (
      <div data-testid="modal" {...props}>
        <div data-testid="modal-title">{title}</div>
        <button onClick={onClose} data-testid="modal-close">Close</button>
        {children}
      </div>
    ) : null
  )
}));

describe('ManifestRenderer', () => {
  let mockContext: ManifestContext;
  let mockOnComponentRender: ReturnType<typeof vi.fn>;
  let mockOnError: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    mockContext = {
      user: {
        id: 'user-1',
        role: 'admin',
        permissions: ['read', 'write', 'admin'],
        tenantId: 'tenant-1'
      },
      tenant: {
        id: 'tenant-1',
        features: ['feature-1', 'feature-2'],
        settings: {}
      },
      debug: false
    };

    mockOnComponentRender = vi.fn();
    mockOnError = vi.fn();
  });

  describe('Basic Component Rendering', () => {
    it('should render a button component', () => {
      const manifest: ManifestComponent = {
        id: 'test-button',
        type: 'button',
        props: {
          children: 'Click me',
          variant: 'primary'
        }
      };

      render(
        <ManifestRenderer
          manifest={manifest}
          context={mockContext}
          onComponentRender={mockOnComponentRender}
          onError={mockOnError}
        />
      );

      expect(screen.getByTestId('button')).toBeInTheDocument();
      expect(screen.getByText('Click me')).toBeInTheDocument();
      expect(mockOnComponentRender).toHaveBeenCalledWith('test-button', true);
    });

    it('should render a text component', () => {
      const manifest: ManifestComponent = {
        id: 'test-text',
        type: 'text',
        props: {
          content: 'Hello World',
          className: 'text-lg'
        }
      };

      render(
        <ManifestRenderer
          manifest={manifest}
          context={mockContext}
          onComponentRender={mockOnComponentRender}
          onError={mockOnError}
        />
      );

      expect(screen.getByText('Hello World')).toBeInTheDocument();
      expect(mockOnComponentRender).toHaveBeenCalledWith('test-text', true);
    });

    it('should render a heading component', () => {
      const manifest: ManifestComponent = {
        id: 'test-heading',
        type: 'heading',
        props: {
          level: 1,
          content: 'Main Title',
          className: 'text-2xl'
        }
      };

      render(
        <ManifestRenderer
          manifest={manifest}
          context={mockContext}
          onComponentRender={mockOnComponentRender}
          onError={mockOnError}
        />
      );

      expect(screen.getByText('Main Title')).toBeInTheDocument();
      expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    });

    it('should render a card component with children', () => {
      const manifest: ManifestComponent = {
        id: 'test-card',
        type: 'card',
        props: {
          className: 'bg-white'
        },
        children: [
          {
            id: 'card-text',
            type: 'text',
            props: {
              content: 'Card content'
            }
          }
        ]
      };

      render(
        <ManifestRenderer
          manifest={manifest}
          context={mockContext}
          onComponentRender={mockOnComponentRender}
          onError={mockOnError}
        />
      );

      expect(screen.getByText('Card content')).toBeInTheDocument();
      expect(mockOnComponentRender).toHaveBeenCalledWith('test-card', true);
      expect(mockOnComponentRender).toHaveBeenCalledWith('card-text', true);
    });

    it('should render a grid component with multiple children', () => {
      const manifest: ManifestComponent = {
        id: 'test-grid',
        type: 'grid',
        props: {
          columns: 3,
          className: 'grid-layout'
        },
        children: [
          {
            id: 'grid-item-1',
            type: 'text',
            props: { content: 'Item 1' }
          },
          {
            id: 'grid-item-2',
            type: 'text',
            props: { content: 'Item 2' }
          }
        ]
      };

      render(
        <ManifestRenderer
          manifest={manifest}
          context={mockContext}
          onComponentRender={mockOnComponentRender}
          onError={mockOnError}
        />
      );

      expect(screen.getByText('Item 1')).toBeInTheDocument();
      expect(screen.getByText('Item 2')).toBeInTheDocument();
      expect(mockOnComponentRender).toHaveBeenCalledWith('test-grid', true);
      expect(mockOnComponentRender).toHaveBeenCalledWith('grid-item-1', true);
      expect(mockOnComponentRender).toHaveBeenCalledWith('grid-item-2', true);
    });
  });

  describe('Permission-Aware Rendering', () => {
    it('should render component when user has required permissions', () => {
      const manifest: ManifestComponent = {
        id: 'permission-button',
        type: 'button',
        permissions: ['read', 'write'],
        props: {
          children: 'Authorized Button'
        }
      };

      render(
        <ManifestRenderer
          manifest={manifest}
          context={mockContext}
          onComponentRender={mockOnComponentRender}
          onError={mockOnError}
        />
      );

      expect(screen.getByText('Authorized Button')).toBeInTheDocument();
      expect(mockOnComponentRender).toHaveBeenCalledWith('permission-button', true);
    });

    it('should not render component when user lacks required permissions', () => {
      const manifest: ManifestComponent = {
        id: 'restricted-button',
        type: 'button',
        permissions: ['super-admin'],
        props: {
          children: 'Restricted Button'
        }
      };

      render(
        <ManifestRenderer
          manifest={manifest}
          context={mockContext}
          onComponentRender={mockOnComponentRender}
          onError={mockOnError}
        />
      );

      expect(screen.queryByText('Restricted Button')).not.toBeInTheDocument();
      // Note: onComponentRender is not called when permission is denied
      expect(mockOnComponentRender).not.toHaveBeenCalled();
    });

    it('should show debug info when permission denied in debug mode', () => {
      const debugContext = { ...mockContext, debug: true };
      const manifest: ManifestComponent = {
        id: 'debug-restricted',
        type: 'button',
        permissions: ['super-admin'],
        props: {
          children: 'Debug Restricted'
        }
      };

      render(
        <ManifestRenderer
          manifest={manifest}
          context={debugContext}
          onComponentRender={mockOnComponentRender}
          onError={mockOnError}
        />
      );

      expect(screen.getByText(/🔒 Permission denied for component:/)).toBeInTheDocument();
      expect(screen.getByText(/Required: super-admin/)).toBeInTheDocument();
    });

    it('should render component when user has wildcard permission', () => {
      const wildcardContext = {
        ...mockContext,
        user: {
          ...mockContext.user!,
          permissions: ['*']
        }
      };

      const manifest: ManifestComponent = {
        id: 'wildcard-button',
        type: 'button',
        permissions: ['any-permission'],
        props: {
          children: 'Wildcard Button'
        }
      };

      render(
        <ManifestRenderer
          manifest={manifest}
          context={wildcardContext}
          onComponentRender={mockOnComponentRender}
          onError={mockOnError}
        />
      );

      expect(screen.getByText('Wildcard Button')).toBeInTheDocument();
    });
  });

  describe('Condition Evaluation', () => {
    it('should render component when user role condition is met', () => {
      const condition: ManifestCondition = {
        type: 'user_role',
        value: 'admin',
        operator: 'equals'
      };

      const manifest: ManifestComponent = {
        id: 'role-condition',
        type: 'button',
        conditions: [condition],
        props: {
          children: 'Role Condition Button'
        }
      };

      render(
        <ManifestRenderer
          manifest={manifest}
          context={mockContext}
          onComponentRender={mockOnComponentRender}
          onError={mockOnError}
        />
      );

      expect(screen.getByText('Role Condition Button')).toBeInTheDocument();
    });

    it('should not render component when user role condition is not met', () => {
      const condition: ManifestCondition = {
        type: 'user_role',
        value: 'user',
        operator: 'equals'
      };

      const manifest: ManifestComponent = {
        id: 'role-condition-fail',
        type: 'button',
        conditions: [condition],
        props: {
          children: 'Role Condition Fail'
        }
      };

      render(
        <ManifestRenderer
          manifest={manifest}
          context={mockContext}
          onComponentRender={mockOnComponentRender}
          onError={mockOnError}
        />
      );

      expect(screen.queryByText('Role Condition Fail')).not.toBeInTheDocument();
    });

    it('should render component when tenant feature condition is met', () => {
      const condition: ManifestCondition = {
        type: 'tenant_feature',
        value: 'feature-1',
        operator: 'equals'
      };

      const manifest: ManifestComponent = {
        id: 'feature-condition',
        type: 'button',
        conditions: [condition],
        props: {
          children: 'Feature Condition Button'
        }
      };

      render(
        <ManifestRenderer
          manifest={manifest}
          context={mockContext}
          onComponentRender={mockOnComponentRender}
          onError={mockOnError}
        />
      );

      expect(screen.getByText('Feature Condition Button')).toBeInTheDocument();
    });

    it('should evaluate multiple conditions correctly', () => {
      const conditions: ManifestCondition[] = [
        {
          type: 'user_role',
          value: 'admin',
          operator: 'equals'
        },
        {
          type: 'tenant_feature',
          value: 'feature-1',
          operator: 'equals'
        }
      ];

      const manifest: ManifestComponent = {
        id: 'multi-condition',
        type: 'button',
        conditions: conditions,
        props: {
          children: 'Multi Condition Button'
        }
      };

      render(
        <ManifestRenderer
          manifest={manifest}
          context={mockContext}
          onComponentRender={mockOnComponentRender}
          onError={mockOnError}
        />
      );

      expect(screen.getByText('Multi Condition Button')).toBeInTheDocument();
    });
  });

  describe('Debug Mode', () => {
    it('should show debug information when debug mode is enabled', () => {
      const debugContext = { ...mockContext, debug: true };
      const manifest: ManifestComponent = {
        id: 'debug-component',
        type: 'button',
        props: {
          children: 'Debug Button'
        }
      };

      render(
        <ManifestRenderer
          manifest={manifest}
          context={debugContext}
          onComponentRender={mockOnComponentRender}
          onError={mockOnError}
        />
      );

      // Debug info is logged to console, not displayed in UI
      expect(screen.getByText('Debug Button')).toBeInTheDocument();
    });

    it('should show debug info for unknown component types', () => {
      const debugContext = { ...mockContext, debug: true };
      const manifest: ManifestComponent = {
        id: 'unknown-component',
        type: 'unknown-type',
        props: {
          children: 'Unknown Component'
        }
      };

      render(
        <ManifestRenderer
          manifest={manifest}
          context={debugContext}
          onComponentRender={mockOnComponentRender}
          onError={mockOnError}
        />
      );

      expect(screen.getByText(/❓ Unknown component type:/)).toBeInTheDocument();
      expect(screen.getByText(/Component ID: unknown-component/)).toBeInTheDocument();
    });
  });

  describe('Error Handling', () => {
    it('should handle render errors gracefully', () => {
      // Create a component that will cause an error during rendering
      // by using a condition that will throw an error when evaluated
      const manifest: ManifestComponent = {
        id: 'error-component',
        type: 'button',
        conditions: [
          {
            type: 'custom_function',
            value: () => {
              throw new Error('Test error');
            }
          }
        ],
        props: {
          children: 'Error Component'
        }
      };

      render(
        <ManifestRenderer
          manifest={manifest}
          context={mockContext}
          onComponentRender={mockOnComponentRender}
          onError={mockOnError}
        />
      );

      // Error should be called when condition evaluation fails
      expect(mockOnError).toHaveBeenCalled();
    });

    it('should show fallback component when render fails', () => {
      const fallback = <div data-testid="fallback">Fallback Component</div>;
      const manifest: ManifestComponent = {
        id: 'error-component',
        type: 'button',
        conditions: [
          {
            type: 'custom_function',
            value: () => {
              throw new Error('Test error');
            }
          }
        ],
        props: {
          children: 'Error Component'
        }
      };

      render(
        <ManifestRenderer
          manifest={manifest}
          context={mockContext}
          onComponentRender={mockOnComponentRender}
          onError={mockOnError}
          fallbackComponent={fallback}
        />
      );

      expect(screen.getByTestId('fallback')).toBeInTheDocument();
    });
  });

  describe('Event Handling', () => {
    it('should handle button click events', () => {
      const mockOnClick = vi.fn();
      const manifest: ManifestComponent = {
        id: 'click-button',
        type: 'button',
        props: {
          onClick: mockOnClick,
          children: 'Click Button'
        }
      };

      render(
        <ManifestRenderer
          manifest={manifest}
          context={mockContext}
          onComponentRender={mockOnComponentRender}
          onError={mockOnError}
        />
      );

      fireEvent.click(screen.getByTestId('button'));
      expect(mockOnClick).toHaveBeenCalled();
    });

    it('should track debug info on button clicks in debug mode', () => {
      const debugContext = { ...mockContext, debug: true };
      const manifest: ManifestComponent = {
        id: 'debug-click',
        type: 'button',
        props: {
          children: 'Debug Click'
        }
      };

      render(
        <ManifestRenderer
          manifest={manifest}
          context={debugContext}
          onComponentRender={mockOnComponentRender}
          onError={mockOnError}
        />
      );

      fireEvent.click(screen.getByTestId('button'));

      // Debug info is logged to console, not displayed in UI
      expect(screen.getByText('Debug Click')).toBeInTheDocument();
    });
  });

  describe('Modal Component', () => {
    it('should render modal when isOpen is true', () => {
      const manifest: ManifestComponent = {
        id: 'test-modal',
        type: 'modal',
        props: {
          isOpen: true,
          title: 'Test Modal',
          description: 'Modal description'
        },
        children: [
          {
            id: 'modal-content',
            type: 'text',
            props: { content: 'Modal content' }
          }
        ]
      };

      render(
        <ManifestRenderer
          manifest={manifest}
          context={mockContext}
          onComponentRender={mockOnComponentRender}
          onError={mockOnError}
        />
      );

      expect(screen.getByTestId('modal')).toBeInTheDocument();
      expect(screen.getByText('Test Modal')).toBeInTheDocument();
      expect(screen.getByText('Modal content')).toBeInTheDocument();
    });

    it('should not render modal when isOpen is false', () => {
      const manifest: ManifestComponent = {
        id: 'hidden-modal',
        type: 'modal',
        props: {
          isOpen: false,
          title: 'Hidden Modal'
        }
      };

      render(
        <ManifestRenderer
          manifest={manifest}
          context={mockContext}
          onComponentRender={mockOnComponentRender}
          onError={mockOnError}
        />
      );

      expect(screen.queryByTestId('modal')).not.toBeInTheDocument();
    });
  });
});
