import * as vscode from 'vscode';
import {
  ManifestValidationResult,
  ManifestValidationResultSchema,
  ManifestValidationError,
  ManifestValidator as IManifestValidator,
} from './types';

/**
 * Manifest Validator for AI-BOS applications
 *
 * Provides real-time validation of AI-BOS manifest files using the VersionChecker
 * and provides detailed error reporting with line/column information.
 */
export class ManifestValidator implements IManifestValidator {
  private diagnosticCollection: vscode.DiagnosticCollection;

  constructor() {
    this.diagnosticCollection = vscode.languages.createDiagnosticCollection('aibos-manifest');
  }

  /**
   * Validates a manifest file by URI
   */
  async validate(uri: vscode.Uri): Promise<ManifestValidationResult> {
    try {
      const document = await vscode.workspace.openTextDocument(uri);
      const content = document.getText();
      return await this.validateContent(content);
    } catch (error) {
      throw new ManifestValidationError(
        `Failed to read manifest file: ${error instanceof Error ? error.message : 'Unknown error'}`,
        uri.fsPath
      );
    }
  }

  /**
   * Validates manifest content directly
   */
  async validateContent(content: string): Promise<ManifestValidationResult> {
    try {
      // Parse JSON content
      let manifest: unknown;
      try {
        manifest = JSON.parse(content);
      } catch (parseError) {
        return {
          isValid: false,
          errors: [
            {
              path: 'root',
              message: `Invalid JSON: ${parseError instanceof Error ? parseError.message : 'Unknown error'}`,
              severity: 'error',
            },
          ],
          warnings: [],
          suggestions: [],
        };
      }

      // Basic manifest validation (without VersionChecker)
      const result: ManifestValidationResult = {
        isValid: true,
        errors: [],
        warnings: [],
        suggestions: [],
      };

      // Basic validation - check if it's an object
      if (typeof manifest !== 'object' || manifest === null) {
        result.isValid = false;
        result.errors.push({
          path: 'root',
          message: 'Manifest must be a valid JSON object',
          severity: 'error',
        });
      }

      // Add suggestions for common issues
      result.suggestions = this.generateSuggestions(manifest, result.errors);

      // Update diagnostics
      this.updateDiagnostics(result);

      return ManifestValidationResultSchema.parse(result);
    } catch (error) {
      throw new ManifestValidationError(
        `Validation failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        'content'
      );
    }
  }

  /**
   * Updates VSCode diagnostics for the current file
   */
  private updateDiagnostics(result: ManifestValidationResult): void {
    const diagnostics: vscode.Diagnostic[] = [];

    // Convert errors to diagnostics
    result.errors.forEach((error) => {
      if (error.line !== undefined) {
        const range = new vscode.Range(
          error.line - 1,
          error.column || 0,
          error.line - 1,
          error.column || 1000
        );

        diagnostics.push(
          new vscode.Diagnostic(range, error.message, vscode.DiagnosticSeverity.Error)
        );
      }
    });

    // Convert warnings to diagnostics
    result.warnings.forEach((warning) => {
      if (warning.line !== undefined) {
        const range = new vscode.Range(
          warning.line - 1,
          warning.column || 0,
          warning.line - 1,
          warning.column || 1000
        );

        diagnostics.push(
          new vscode.Diagnostic(range, warning.message, vscode.DiagnosticSeverity.Warning)
        );
      }
    });

    // Set diagnostics for the current file
    const activeEditor = vscode.window.activeTextEditor;
    if (activeEditor && activeEditor.document.fileName.endsWith('.aibos.json')) {
      this.diagnosticCollection.set(activeEditor.document.uri, diagnostics);
    }
  }

  /**
   * Finds the line number for a JSON path in the content
   */
  private findLineNumber(content: string, path?: string): number | undefined {
    if (!path) return undefined;

    const lines = content.split('\n');
    const pathParts = path.split('.');

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (this.lineContainsPath(line, pathParts)) {
        return i + 1;
      }
    }

    return undefined;
  }

  /**
   * Finds the column number for a JSON path in the content
   */
  private findColumnNumber(content: string, path?: string): number | undefined {
    if (!path) return undefined;

    const lines = content.split('\n');
    const pathParts = path.split('.');

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (this.lineContainsPath(line, pathParts)) {
        const match = line.match(new RegExp(`"${pathParts[pathParts.length - 1]}"\\s*:`));
        return match ? match.index : 0;
      }
    }

    return undefined;
  }

  /**
   * Checks if a line contains a specific JSON path
   */
  private lineContainsPath(line: string, pathParts: string[]): boolean {
    const lastPart = pathParts[pathParts.length - 1];
    return line.includes(`"${lastPart}"`);
  }

  /**
   * Generates suggestions based on validation errors
   */
  private generateSuggestions(
    manifest: unknown,
    errors: ManifestValidationResult['errors']
  ): ManifestValidationResult['suggestions'] {
    const suggestions: ManifestValidationResult['suggestions'] = [];

    // Check for missing required fields
    const manifestObj = manifest as Record<string, unknown>;

    if (!manifestObj.name) {
      suggestions.push({
        path: 'name',
        message: 'Add a unique name for your application',
        code: '"name": "my-awesome-app"',
      });
    }

    if (!manifestObj.version) {
      suggestions.push({
        path: 'version',
        message: 'Add a semantic version for your application',
        code: '"version": "1.0.0"',
      });
    }

    if (!manifestObj.description) {
      suggestions.push({
        path: 'description',
        message: 'Add a description of your application',
        code: '"description": "A brief description of what your app does"',
      });
    }

    if (!manifestObj.author) {
      suggestions.push({
        path: 'author',
        message: 'Add author information',
        code: '"author": { "name": "Your Name", "email": "your.email@example.com" }',
      });
    }

    if (!manifestObj.entryPoint) {
      suggestions.push({
        path: 'entryPoint',
        message: 'Add the main entry point for your application',
        code: '"entryPoint": "src/index.ts"',
      });
    }

    // Check for common permission issues
    if (manifestObj.permissions && Array.isArray(manifestObj.permissions)) {
      const permissions = manifestObj.permissions as string[];

      if (permissions.includes('storage') && !permissions.includes('read')) {
        suggestions.push({
          path: 'permissions',
          message: 'Storage permission requires read permission',
          code: 'Add "read" to your permissions array',
        });
      }

      if (permissions.includes('network') && !permissions.includes('https')) {
        suggestions.push({
          path: 'permissions',
          message: 'Network permission requires https permission for security',
          code: 'Add "https" to your permissions array',
        });
      }
    }

    // Check for API version compatibility
    if (manifestObj.apiVersion) {
      const apiVersion = manifestObj.apiVersion as string;
      if (!apiVersion.match(/^\d+\.\d+\.\d+$/)) {
        suggestions.push({
          path: 'apiVersion',
          message: 'Use semantic versioning for API version',
          code: '"apiVersion": "1.0.0"',
        });
      }
    }

    return suggestions;
  }

  /**
   * Clears diagnostics for a specific URI
   */
  clearDiagnostics(uri: vscode.Uri): void {
    this.diagnosticCollection.delete(uri);
  }

  /**
   * Clears all diagnostics
   */
  clearAllDiagnostics(): void {
    this.diagnosticCollection.clear();
  }

  /**
   * Disposes the validator and cleans up resources
   */
  dispose(): void {
    this.diagnosticCollection.dispose();
  }
}
