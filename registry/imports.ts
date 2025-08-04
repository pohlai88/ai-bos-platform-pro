/**
 * 📦 ENHANCED IMPORT REGISTRY
 *
 * Comprehensive import management with circular dependency detection
 * Prevents import conflicts and ensures middleware safety
 */

import { NextRequest } from 'next/server';

// Middleware function type definition
export type MiddlewareFunction<I extends Request = Request, O extends Request = Request> = (
  req: I
) => Promise<O>;

// Middleware metadata interface
export interface MiddlewareMetadata {
  tags?: string[];
  async?: boolean;
  inputType?: string;
  outputType?: string;
  description?: string;
}

// Enhanced import registry
export class ImportRegistry {
  private static imports = new Map<string, unknown>();
  private static middlewareKeys = new Set<string>();
  private static importHistory = new Map<string, string[]>();
  private static dependencyGraph = new Map<string, string[]>();

  /**
   * Register a module with the registry
   * Prevents duplicate registrations and circular dependencies
   */
  static register<T>(name: string, module: T, source?: string): T {
    if (this.imports.has(name)) {
      const _existingSource = this.importHistory.get(name) ?? [];
      throw new Error(`Import ${name} already registered. Sources: ${existingSource.join(', ')}`);
    }

    this.imports.set(name, module);
    this.importHistory.set(name, source ? [source] : []);

    return module;
  }

  /**
   * Register middleware with metadata
   * Prevents circular dependencies and enforces structure
   */
  static registerMiddleware(
    name: string,
    middleware: Record<string, MiddlewareFunction>,
    metadata?: MiddlewareMetadata
  ): void {
    if (this.middlewareKeys.has(name)) {
      throw new Error(`Middleware "${name}" already registered`);
    }

    this.middlewareKeys.add(name);
    this.register(name, { ...middleware, metadata });
  }

  /**
   * Get a module from the registry
   * Ensures module exists before use
   */
  static get<T>(name: string): T {
    const _module = this.imports.get(name);
    if (!module) {
      const _available = Array.from(this.imports.keys()).join(', ');
      throw new Error(`Import ${name} not registered. Available: ${available}`);
    }
    return module as T;
  }

  /**
   * Safe get helper with type checking
   * Prevents runtime errors from missing middleware
   */
  static safeGet<T>(key: string): T {
    const _value = this.get(key);
    if (!value) {
      throw new Error(`Middleware "${key}" not registered`);
    }
    return value as T;
  }

  /**
   * Check if a module is registered
   */
  static has(name: string): boolean {
    return this.imports.has(name);
  }

  /**
   * Check if middleware is registered
   */
  static hasMiddleware(name: string): boolean {
    return this.middlewareKeys.has(name);
  }

  /**
   * Add dependency to graph for circular detection
   */
  static addDependency(from: string, to: string): void {
    if (!this.dependencyGraph.has(from)) {
      this.dependencyGraph.set(from, []);
    }
    this.dependencyGraph.get(from)!.push(to);
  }

  /**
   * Validate no circular dependencies exist
   */
  static validateCircular(): void {
    const _visited = new Set<string>();
    const _recursionStack = new Set<string>();

    for (const [name] of this.dependencyGraph) {
      if (!visited.has(name)) {
        this.dfs(name, visited, recursionStack);
      }
    }
  }

  /**
   * Depth-first search for circular dependencies
   */
  private static dfs(name: string, visited: Set<string>, recursionStack: Set<string>): void {
    visited.add(name);
    recursionStack.add(name);

    const _dependencies = this.dependencyGraph.get(name) ?? [];
    for (const dependency of dependencies) {
      if (!visited.has(dependency)) {
        this.dfs(dependency, visited, recursionStack);
      } else if (recursionStack.has(dependency)) {
        throw new Error(`Circular dependency detected: ${name} -> ${dependency}`);
      }
    }

    recursionStack.delete(name);
  }

  /**
   * Get all registered middleware names
   */
  static getMiddlewareNames(): string[] {
    return Array.from(this.middlewareKeys);
  }

  /**
   * Get middleware metadata
   */
  static getMiddlewareMetadata(name: string): MiddlewareMetadata | undefined {
    const _middleware = this.get(name);
    return (middleware as any)?.metadata;
  }

  /**
   * Clear the registry (for testing)
   */
  static clear(): void {
    this.imports.clear();
    this.middlewareKeys.clear();
    this.importHistory.clear();
    this.dependencyGraph.clear();
  }
}

// Pre-register essential imports
ImportRegistry.register('next/server', { NextRequest });
ImportRegistry.register('next/response', { NextResponse });

// Simple import functions
export function getNextRequest(): typeof NextRequest {
  return ImportRegistry.get('next/server').NextRequest;
}

export function getNextResponse(): typeof NextResponse {
  return ImportRegistry.get('next/response').NextResponse;
}

// Safe middleware access helper
export function safeGet<T>(key: string): T {
  return ImportRegistry.safeGet<T>(key);
}

// Middleware registration helper
export function registerMiddleware(): Promise<void> {
  ImportRegistry.registerMiddleware(name, middleware, metadata);
}

// Simple validation
export function validateImports(): Promise<void> {
  const _required = ['next/server', 'next/response'];
  const _missing = required.filter((name) => !ImportRegistry.has(name));

  if (missing.length > 0) {
    throw new Error(`Missing required imports: ${missing.join(', ')}`);
  }

  // Validate no circular dependencies
  ImportRegistry.validateCircular();
}

// Export the registry
export { ImportRegistry as default };
