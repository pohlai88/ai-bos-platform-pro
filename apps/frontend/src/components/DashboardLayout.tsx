import React, { useState, useEffect } from 'react';
import ManifestRenderer, { ManifestComponent, ManifestContext } from './ManifestRenderer';

/**
 * Dashboard Layout Component
 * 
 * Provides flexible grid-based layouts using the ManifestRenderer system.
 * Supports responsive design, drag-and-drop (future), and dynamic layout updates.
 */

export interface DashboardLayoutProps {
  layout: ManifestComponent;
  context: ManifestContext;
  onLayoutChange?: (newLayout: ManifestComponent) => void;
  onComponentRender?: (componentId: string, success: boolean) => void;
  onError?: (error: Error, componentId: string) => void;
  className?: string;
  editable?: boolean;
  responsive?: boolean;
}

export interface LayoutBreakpoint {
  name: string;
  minWidth: number;
  columns: number;
  gap: number;
}

const DashboardLayout: React.FC<DashboardLayoutProps> = ({
  layout,
  context,
  onLayoutChange,
  onComponentRender,
  onError,
  className = '',
  editable = false,
  responsive = true
}) => {
  const [currentLayout, setCurrentLayout] = useState<ManifestComponent>(layout);
  const [windowWidth, setWindowWidth] = useState<number>(typeof window !== 'undefined' ? window.innerWidth : 1200);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  // Responsive breakpoints
  const breakpoints: LayoutBreakpoint[] = [
    { name: 'xs', minWidth: 0, columns: 1, gap: 16 },
    { name: 'sm', minWidth: 640, columns: 2, gap: 20 },
    { name: 'md', minWidth: 768, columns: 3, gap: 24 },
    { name: 'lg', minWidth: 1024, columns: 4, gap: 24 },
    { name: 'xl', minWidth: 1280, columns: 5, gap: 32 },
    { name: '2xl', minWidth: 1536, columns: 6, gap: 32 }
  ];

  // Get current breakpoint
  const getCurrentBreakpoint = (): LayoutBreakpoint => {
    return breakpoints.reduce((current, breakpoint) => {
      if (windowWidth >= breakpoint.minWidth) {
        return breakpoint;
      }
      return current;
    }, breakpoints[0]);
  };

  // Update layout for responsive design
  const updateLayoutForBreakpoint = (breakpoint: LayoutBreakpoint): ManifestComponent => {
    if (!responsive) return currentLayout;

    const updatedLayout = { ...currentLayout };
    
    // Update grid columns based on breakpoint
    if (updatedLayout.type === 'grid') {
      updatedLayout.props = {
        ...updatedLayout.props,
        columns: breakpoint.columns,
        gap: breakpoint.gap
      };
    }

    // Recursively update child grids
    if (updatedLayout.children) {
      updatedLayout.children = updatedLayout.children.map(child => {
        if (child.type === 'grid') {
          return {
            ...child,
            props: {
              ...child.props,
              columns: Math.min(child.props?.columns || breakpoint.columns, breakpoint.columns),
              gap: breakpoint.gap
            }
          };
        }
        return child;
      });
    }

    return updatedLayout;
  };

  // Handle window resize
  useEffect(() => {
    if (!responsive) return;

    const handleResize = () => {
      setWindowWidth(window.innerWidth);
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [responsive]);

  // Update layout when breakpoint changes
  useEffect(() => {
    if (!responsive) return;

    const breakpoint = getCurrentBreakpoint();
    const updatedLayout = updateLayoutForBreakpoint(breakpoint);
    
    if (JSON.stringify(updatedLayout) !== JSON.stringify(currentLayout)) {
      setCurrentLayout(updatedLayout);
      onLayoutChange?.(updatedLayout);
    }
  }, [windowWidth, responsive]);

  // Handle component render events
  const handleComponentRender = (componentId: string, success: boolean) => {
    onComponentRender?.(componentId, success);
    
    if (context.debug) {
      console.log(`📊 Dashboard Layout: Component ${componentId} rendered ${success ? 'successfully' : 'with errors'}`);
    }
  };

  // Handle component errors
  const handleComponentError = (error: Error, componentId: string) => {
    onError?.(error, componentId);
    
    if (context.debug) {
      console.error(`❌ Dashboard Layout: Error in component ${componentId}:`, error);
    }
  };

  // Generate responsive CSS classes
  const getResponsiveClasses = (): string => {
    if (!responsive) return '';

    const breakpoint = getCurrentBreakpoint();
    return `grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-4 sm:gap-5 md:gap-6 lg:gap-6 xl:gap-8 2xl:gap-8`;
  };

  // Render layout with responsive wrapper
  return (
    <div 
      className={`
        dashboard-layout
        ${editable ? 'dashboard-layout--editable' : ''}
        ${responsive ? 'dashboard-layout--responsive' : ''}
        ${className}
      `}
      data-breakpoint={getCurrentBreakpoint().name}
      data-editable={editable}
    >
      {/* Layout Header (if editable) */}
      {editable && (
        <div className="dashboard-layout__header mb-4 p-4 bg-gray-50 border border-gray-200 rounded-lg">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-gray-900">
              Dashboard Layout
            </h3>
            <div className="flex items-center space-x-2">
              <span className="text-sm text-gray-600">
                Breakpoint: {getCurrentBreakpoint().name}
              </span>
              <span className="text-sm text-gray-600">
                Columns: {getCurrentBreakpoint().columns}
              </span>
            </div>
          </div>
          
          {context.debug && (
            <div className="mt-2 p-2 bg-blue-50 border border-blue-200 rounded text-xs text-blue-800">
              <strong>Debug Mode:</strong> Layout updates and component rendering are being logged
            </div>
          )}
        </div>
      )}

      {/* Main Layout Content */}
      <div className={`
        dashboard-layout__content
        ${responsive ? getResponsiveClasses() : ''}
        ${isDragging ? 'dashboard-layout__content--dragging' : ''}
      `}>
        <ManifestRenderer
          manifest={currentLayout}
          context={context}
          onComponentRender={handleComponentRender}
          onError={handleComponentError}
          fallbackComponent={
            <div className="p-8 text-center text-gray-500 border-2 border-dashed border-gray-300 rounded-lg">
              <p>No layout content available</p>
            </div>
          }
        />
      </div>

      {/* Layout Footer (if editable) */}
      {editable && (
        <div className="dashboard-layout__footer mt-4 p-4 bg-gray-50 border border-gray-200 rounded-lg">
          <div className="flex items-center justify-between text-sm text-gray-600">
            <span>
              Components: {currentLayout.children?.length || 0}
            </span>
            <span>
              Last updated: {new Date().toLocaleTimeString()}
            </span>
          </div>
        </div>
      )}

      {/* Responsive Indicator (debug mode) */}
      {context.debug && responsive && (
        <div className="fixed bottom-4 right-4 p-2 bg-black bg-opacity-75 text-white text-xs rounded">
          <div>Breakpoint: {getCurrentBreakpoint().name}</div>
          <div>Width: {windowWidth}px</div>
          <div>Columns: {getCurrentBreakpoint().columns}</div>
        </div>
      )}
    </div>
  );
};

export default DashboardLayout; 