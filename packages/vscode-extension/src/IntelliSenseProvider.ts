import * as vscode from 'vscode';
import {
  IntelliSenseProviderInterface,
  IntelliSenseProvider as IIntelliSenseProvider,
  IntelliSenseError,
} from './types';

/**
 * IntelliSense Provider for AI-BOS APIs
 *
 * Provides code completion, hover information, and definition lookup
 * for AI-BOS platform APIs and manifest properties.
 */
export class IntelliSenseProvider implements IntelliSenseProviderInterface {
  private completionItems: Map<string, vscode.CompletionItem[]> = new Map();
  private hoverItems: Map<string, vscode.Hover> = new Map();
  private definitionItems: Map<string, vscode.Definition> = new Map();

  constructor() {
    this.initializeCompletionItems();
    this.initializeHoverItems();
    this.initializeDefinitionItems();
  }

  /**
   * Provides completion items for the given document and position
   */
  async provideCompletions(
    document: vscode.TextDocument,
    position: vscode.Position,
    token: vscode.CancellationToken
  ): Promise<vscode.CompletionItem[]> {
    try {
      const items: vscode.CompletionItem[] = [];
      const lineText = document.lineAt(position.line).text;
      const wordRange = document.getWordRangeAtPosition(position);
      const word = wordRange ? document.getText(wordRange) : '';

      // Check if we're in a JSON file (manifest)
      if (document.languageId === 'json' || document.fileName.endsWith('.aibos.json')) {
        items.push(...this.getManifestCompletions(lineText, position, word));
      }

      // Check if we're in a TypeScript/JavaScript file
      if (document.languageId === 'typescript' || document.languageId === 'javascript') {
        items.push(...this.getAPICompletions(lineText, position, word));
      }

      return items;
    } catch (error) {
      throw new IntelliSenseError(
        `Failed to provide completions: ${error instanceof Error ? error.message : 'Unknown error'}`,
        { id: 'completion', name: 'Completion Provider', description: 'Provides code completion' }
      );
    }
  }

  /**
   * Provides hover information for the given document and position
   */
  async provideHover(
    document: vscode.TextDocument,
    position: vscode.Position,
    token: vscode.CancellationToken
  ): Promise<vscode.Hover | undefined> {
    try {
      const wordRange = document.getWordRangeAtPosition(position);
      if (!wordRange) return undefined;

      const word = document.getText(wordRange);
      const lineText = document.lineAt(position.line).text;

      // Check if we're in a JSON file (manifest)
      if (document.languageId === 'json' || document.fileName.endsWith('.aibos.json')) {
        const hover = this.getManifestHover(word, lineText);
        if (hover) return hover;
      }

      // Check if we're in a TypeScript/JavaScript file
      if (document.languageId === 'typescript' || document.languageId === 'javascript') {
        const hover = this.getAPIHover(word, lineText);
        if (hover) return hover;
      }

      return undefined;
    } catch (error) {
      throw new IntelliSenseError(
        `Failed to provide hover: ${error instanceof Error ? error.message : 'Unknown error'}`,
        { id: 'hover', name: 'Hover Provider', description: 'Provides hover information' }
      );
    }
  }

  /**
   * Provides definition lookup for the given document and position
   */
  async provideDefinition(
    document: vscode.TextDocument,
    position: vscode.Position,
    token: vscode.CancellationToken
  ): Promise<vscode.Definition | undefined> {
    try {
      const wordRange = document.getWordRangeAtPosition(position);
      if (!wordRange) return undefined;

      const word = document.getText(wordRange);

      // Check if we're in a TypeScript/JavaScript file
      if (document.languageId === 'typescript' || document.languageId === 'javascript') {
        const definition = this.getAPIDefinition(word);
        if (definition) return definition;
      }

      return undefined;
    } catch (error) {
      throw new IntelliSenseError(
        `Failed to provide definition: ${error instanceof Error ? error.message : 'Unknown error'}`,
        { id: 'definition', name: 'Definition Provider', description: 'Provides definition lookup' }
      );
    }
  }

  /**
   * Initializes completion items for manifest properties
   */
  private initializeCompletionItems(): void {
    // Manifest completion items
    const manifestItems: vscode.CompletionItem[] = [
      {
        label: 'name',
        kind: vscode.CompletionItemKind.Property,
        detail: 'Application name',
        documentation: 'The unique name of your AI-BOS application',
        insertText: '"name": "${1:my-app}"',
        insertTextFormat: vscode.InsertTextFormat.Snippet,
        sortText: '01',
      },
      {
        label: 'version',
        kind: vscode.CompletionItemKind.Property,
        detail: 'Application version',
        documentation: 'Semantic version of your application (e.g., "1.0.0")',
        insertText: '"version": "${1:1.0.0}"',
        insertTextFormat: vscode.InsertTextFormat.Snippet,
        sortText: '02',
      },
      {
        label: 'description',
        kind: vscode.CompletionItemKind.Property,
        detail: 'Application description',
        documentation: 'Brief description of what your application does',
        insertText: '"description": "${1:A brief description of your app}"',
        insertTextFormat: vscode.InsertTextFormat.Snippet,
        sortText: '03',
      },
      {
        label: 'author',
        kind: vscode.CompletionItemKind.Property,
        detail: 'Author information',
        documentation: 'Author details for the application',
        insertText:
          '"author": {\n\t"name": "${1:Your Name}",\n\t"email": "${2:your.email@example.com}"\n}',
        insertTextFormat: vscode.InsertTextFormat.Snippet,
        sortText: '04',
      },
      {
        label: 'entryPoint',
        kind: vscode.CompletionItemKind.Property,
        detail: 'Main entry point',
        documentation: 'The main entry point file for your application',
        insertText: '"entryPoint": "${1:src/index.ts}"',
        insertTextFormat: vscode.InsertTextFormat.Snippet,
        sortText: '05',
      },
      {
        label: 'permissions',
        kind: vscode.CompletionItemKind.Property,
        detail: 'Required permissions',
        documentation: 'Array of permissions required by your application',
        insertText: '"permissions": [\n\t"${1:read}",\n\t"${2:write}"\n]',
        insertTextFormat: vscode.InsertTextFormat.Snippet,
        sortText: '06',
      },
      {
        label: 'apiVersion',
        kind: vscode.CompletionItemKind.Property,
        detail: 'API version',
        documentation: 'AI-BOS API version this app is compatible with',
        insertText: '"apiVersion": "${1:1.0.0}"',
        insertTextFormat: vscode.InsertTextFormat.Snippet,
        sortText: '07',
      },
      {
        label: 'dependencies',
        kind: vscode.CompletionItemKind.Property,
        detail: 'External dependencies',
        documentation: 'External dependencies required by your application',
        insertText: '"dependencies": {\n\t"${1:package-name}": "${2:^1.0.0}"\n}',
        insertTextFormat: vscode.InsertTextFormat.Snippet,
        sortText: '08',
      },
      {
        label: 'settings',
        kind: vscode.CompletionItemKind.Property,
        detail: 'Application settings',
        documentation: 'Default settings for your application',
        insertText: '"settings": {\n\t"${1:setting-name}": "${2:default-value}"\n}',
        insertTextFormat: vscode.InsertTextFormat.Snippet,
        sortText: '09',
      },
    ];

    this.completionItems.set('manifest', manifestItems);

    // Permission completion items
    const permissionItems: vscode.CompletionItem[] = [
      {
        label: 'read',
        kind: vscode.CompletionItemKind.Value,
        detail: 'Read permission',
        documentation: 'Allows reading files and data',
        insertText: 'read',
        sortText: '01',
      },
      {
        label: 'write',
        kind: vscode.CompletionItemKind.Value,
        detail: 'Write permission',
        documentation: 'Allows writing files and data',
        insertText: 'write',
        sortText: '02',
      },
      {
        label: 'network',
        kind: vscode.CompletionItemKind.Value,
        detail: 'Network permission',
        documentation: 'Allows network requests',
        insertText: 'network',
        sortText: '03',
      },
      {
        label: 'storage',
        kind: vscode.CompletionItemKind.Value,
        detail: 'Storage permission',
        documentation: 'Allows persistent storage access',
        insertText: 'storage',
        sortText: '04',
      },
      {
        label: 'https',
        kind: vscode.CompletionItemKind.Value,
        detail: 'HTTPS permission',
        documentation: 'Allows HTTPS requests only',
        insertText: 'https',
        sortText: '05',
      },
    ];

    this.completionItems.set('permissions', permissionItems);

    // API completion items
    const apiItems: vscode.CompletionItem[] = [
      {
        label: 'aibos',
        kind: vscode.CompletionItemKind.Module,
        detail: 'AI-BOS Platform API',
        documentation: 'Main AI-BOS platform API namespace',
        insertText: 'aibos',
        sortText: '01',
      },
      {
        label: 'aibos.security',
        kind: vscode.CompletionItemKind.Module,
        detail: 'Security Context API',
        documentation: 'Security and permission management',
        insertText: 'aibos.security',
        sortText: '02',
      },
      {
        label: 'aibos.state',
        kind: vscode.CompletionItemKind.Module,
        detail: 'State Bus API',
        documentation: 'Inter-app state management',
        insertText: 'aibos.state',
        sortText: '03',
      },
      {
        label: 'aibos.audit',
        kind: vscode.CompletionItemKind.Module,
        detail: 'Audit Logger API',
        documentation: 'Audit logging and monitoring',
        insertText: 'aibos.audit',
        sortText: '04',
      },
      {
        label: 'aibos.monetization',
        kind: vscode.CompletionItemKind.Module,
        detail: 'Monetization API',
        documentation: 'In-app purchases and licensing',
        insertText: 'aibos.monetization',
        sortText: '05',
      },
    ];

    this.completionItems.set('api', apiItems);
  }

  /**
   * Initializes hover items
   */
  private initializeHoverItems(): void {
    // Manifest hover items
    const manifestHovers = new Map<string, vscode.Hover>([
      [
        'name',
        new vscode.Hover(
          '**Application Name**\n\nThe unique identifier for your AI-BOS application. Must be lowercase, contain only letters, numbers, and hyphens.'
        ),
      ],
      [
        'version',
        new vscode.Hover(
          '**Application Version**\n\nSemantic version following the format MAJOR.MINOR.PATCH (e.g., "1.0.0")'
        ),
      ],
      [
        'description',
        new vscode.Hover(
          '**Application Description**\n\nBrief description explaining what your application does and its purpose.'
        ),
      ],
      [
        'author',
        new vscode.Hover(
          '**Author Information**\n\nObject containing author details including name and email address.'
        ),
      ],
      [
        'entryPoint',
        new vscode.Hover(
          '**Entry Point**\n\nThe main file that will be executed when your application starts.'
        ),
      ],
      [
        'permissions',
        new vscode.Hover(
          '**Permissions**\n\nArray of permissions required by your application to function properly.'
        ),
      ],
      [
        'apiVersion',
        new vscode.Hover(
          '**API Version**\n\nThe AI-BOS platform API version this application is compatible with.'
        ),
      ],
      [
        'dependencies',
        new vscode.Hover(
          '**Dependencies**\n\nExternal packages and libraries required by your application.'
        ),
      ],
      [
        'settings',
        new vscode.Hover('**Settings**\n\nDefault configuration settings for your application.'),
      ],
    ]);

    this.hoverItems.set('manifest', manifestHovers);

    // API hover items
    const apiHovers = new Map<string, vscode.Hover>([
      [
        'aibos',
        new vscode.Hover(
          '**AI-BOS Platform API**\n\nMain namespace for accessing AI-BOS platform features and services.'
        ),
      ],
      [
        'aibos.security',
        new vscode.Hover(
          '**Security Context API**\n\nProvides security monitoring, permission enforcement, and quota management.'
        ),
      ],
      [
        'aibos.state',
        new vscode.Hover(
          '**State Bus API**\n\nManages inter-app communication and shared state persistence.'
        ),
      ],
      [
        'aibos.audit',
        new vscode.Hover(
          '**Audit Logger API**\n\nProvides comprehensive audit logging and monitoring capabilities.'
        ),
      ],
      [
        'aibos.monetization',
        new vscode.Hover(
          '**Monetization API**\n\nHandles in-app purchases, license verification, and revenue tracking.'
        ),
      ],
    ]);

    this.hoverItems.set('api', apiHovers);
  }

  /**
   * Initializes definition items
   */
  private initializeDefinitionItems(): void {
    // API definition items (simplified - in real implementation, these would point to actual source files)
    const apiDefinitions = new Map<string, vscode.Definition>([
      [
        'aibos',
        new vscode.Location(
          vscode.Uri.parse('file:///node_modules/@aibos/types/index.d.ts'),
          new vscode.Position(0, 0)
        ),
      ],
      [
        'aibos.security',
        new vscode.Location(
          vscode.Uri.parse('file:///node_modules/@aibos/security-context/index.d.ts'),
          new vscode.Position(0, 0)
        ),
      ],
      [
        'aibos.state',
        new vscode.Location(
          vscode.Uri.parse('file:///node_modules/@aibos/state-bus/index.d.ts'),
          new vscode.Position(0, 0)
        ),
      ],
      [
        'aibos.audit',
        new vscode.Location(
          vscode.Uri.parse('file:///node_modules/@aibos/audit-logger/index.d.ts'),
          new vscode.Position(0, 0)
        ),
      ],
      [
        'aibos.monetization',
        new vscode.Location(
          vscode.Uri.parse('file:///node_modules/@aibos/monetization/index.d.ts'),
          new vscode.Position(0, 0)
        ),
      ],
    ]);

    this.definitionItems.set('api', apiDefinitions);
  }

  /**
   * Gets manifest completion items based on context
   */
  private getManifestCompletions(
    lineText: string,
    position: vscode.Position,
    word: string
  ): vscode.CompletionItem[] {
    const items: vscode.CompletionItem[] = [];

    // Check if we're in the permissions array
    if (lineText.includes('"permissions"') || lineText.includes('permissions')) {
      const permissionItems = this.completionItems.get('permissions') || [];
      items.push(...permissionItems);
    } else {
      // General manifest properties
      const manifestItems = this.completionItems.get('manifest') || [];
      items.push(...manifestItems);
    }

    return items;
  }

  /**
   * Gets API completion items based on context
   */
  private getAPICompletions(
    lineText: string,
    position: vscode.Position,
    word: string
  ): vscode.CompletionItem[] {
    const items: vscode.CompletionItem[] = [];

    // Check if we're typing 'aibos' or related APIs
    if (word.startsWith('aibos') || lineText.includes('aibos')) {
      const apiItems = this.completionItems.get('api') || [];
      items.push(...apiItems);
    }

    return items;
  }

  /**
   * Gets manifest hover information
   */
  private getManifestHover(word: string, lineText: string): vscode.Hover | undefined {
    const manifestHovers = this.hoverItems.get('manifest') as Map<string, vscode.Hover>;
    return manifestHovers?.get(word);
  }

  /**
   * Gets API hover information
   */
  private getAPIHover(word: string, lineText: string): vscode.Hover | undefined {
    const apiHovers = this.hoverItems.get('api') as Map<string, vscode.Hover>;
    return apiHovers?.get(word);
  }

  /**
   * Gets API definition
   */
  private getAPIDefinition(word: string): vscode.Definition | undefined {
    const apiDefinitions = this.definitionItems.get('api') as Map<string, vscode.Definition>;
    return apiDefinitions?.get(word);
  }

  /**
   * Registers the provider with VSCode
   */
  static register(context: vscode.ExtensionContext): vscode.Disposable[] {
    const provider = new IntelliSenseProvider();

    const disposables: vscode.Disposable[] = [
      vscode.languages.registerCompletionItemProvider(
        ['json', 'typescript', 'javascript'],
        provider,
        '"',
        '.',
        ':'
      ),
      vscode.languages.registerHoverProvider(['json', 'typescript', 'javascript'], provider),
      vscode.languages.registerDefinitionProvider(['typescript', 'javascript'], provider),
    ];

    return disposables;
  }

  /**
   * Disposes the provider and cleans up resources
   */
  dispose(): void {
    this.completionItems.clear();
    this.hoverItems.clear();
    this.definitionItems.clear();
  }
}
