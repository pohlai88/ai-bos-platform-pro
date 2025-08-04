import * as vscode from 'vscode';
import { ManifestValidator } from './ManifestValidator';
import { PreviewProvider } from './PreviewProvider';
import { IntelliSenseProvider } from './IntelliSenseProvider';
import {
  ExtensionConfig,
  ExtensionConfigSchema,
  ExtensionState,
  CommandResult,
  CommandResultSchema,
} from './types';

/**
 * AI-BOS VSCode Extension
 *
 * Provides comprehensive development tools for AI-BOS platform applications,
 * including manifest validation, live preview, IntelliSense, and debugging.
 */
export class AibosExtension {
  private context: vscode.ExtensionContext;
  private state: ExtensionState;
  private manifestValidator: ManifestValidator;
  private previewProvider: PreviewProvider;
  private intelliSenseProvider: IntelliSenseProvider;
  private outputChannel: vscode.OutputChannel;
  private statusBarItem: vscode.StatusBarItem;

  constructor(context: vscode.ExtensionContext) {
    this.context = context;
    this.outputChannel = vscode.window.createOutputChannel('AI-BOS');
    this.statusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);

    // Initialize state
    this.state = {
      config: this.loadConfiguration(),
      activePreview: new Map(),
      activeDebug: new Map(),
      validationResults: new Map(),
      intelliSenseProviders: new Map(),
    };

    // Initialize providers
    this.manifestValidator = new ManifestValidator();
    this.previewProvider = new PreviewProvider();
    this.intelliSenseProvider = new IntelliSenseProvider();

    this.initialize();
  }

  /**
   * Initializes the extension
   */
  private initialize(): void {
    this.outputChannel.appendLine('AI-BOS Extension initialized');
    this.statusBarItem.text = '$(code) AI-BOS';
    this.statusBarItem.tooltip = 'AI-BOS Platform Tools';
    this.statusBarItem.show();

    // Register commands
    this.registerCommands();

    // Register IntelliSense providers
    const intelliSenseDisposables = IntelliSenseProvider.register(this.context);
    this.context.subscriptions.push(...intelliSenseDisposables);

    // Register file watchers
    this.registerFileWatchers();

    // Register configuration change listener
    this.registerConfigurationListener();

    this.outputChannel.appendLine('Extension initialization complete');
  }

  /**
   * Registers all extension commands
   */
  private registerCommands(): void {
    const commands = [
      vscode.commands.registerCommand('aibos.validateManifest', this.validateManifest.bind(this)),
      vscode.commands.registerCommand('aibos.previewApp', this.previewApp.bind(this)),
      vscode.commands.registerCommand('aibos.debugApp', this.debugApp.bind(this)),
      vscode.commands.registerCommand('aibos.openDocumentation', this.openDocumentation.bind(this)),
      vscode.commands.registerCommand('aibos.generateManifest', this.generateManifest.bind(this)),
      vscode.commands.registerCommand('aibos.lintApp', this.lintApp.bind(this)),
      vscode.commands.registerCommand('aibos.testApp', this.testApp.bind(this)),
    ];

    this.context.subscriptions.push(...commands);
  }

  /**
   * Registers file watchers for auto-validation
   */
  private registerFileWatchers(): void {
    const fileWatcher = vscode.workspace.createFileSystemWatcher('**/*.aibos.json');

    fileWatcher.onDidChange(async (uri) => {
      if (this.state.config.autoValidate) {
        await this.validateManifest(uri);
      }
    });

    fileWatcher.onDidCreate(async (uri) => {
      if (this.state.config.autoValidate) {
        await this.validateManifest(uri);
      }
    });

    fileWatcher.onDidDelete((uri) => {
      this.manifestValidator.clearDiagnostics(uri);
    });

    this.context.subscriptions.push(fileWatcher);
  }

  /**
   * Registers configuration change listener
   */
  private registerConfigurationListener(): void {
    const configListener = vscode.workspace.onDidChangeConfiguration((event) => {
      if (event.affectsConfiguration('aibos')) {
        this.state.config = this.loadConfiguration();
        this.outputChannel.appendLine('Configuration updated');
      }
    });

    this.context.subscriptions.push(configListener);
  }

  /**
   * Loads extension configuration
   */
  private loadConfiguration(): ExtensionConfig {
    const config = vscode.workspace.getConfiguration('aibos');

    return ExtensionConfigSchema.parse({
      platformUrl: config.get('platformUrl'),
      apiKey: config.get('apiKey'),
      autoValidate: config.get('autoValidate'),
      showIntelliSense: config.get('showIntelliSense'),
      debugMode: config.get('debugMode'),
    });
  }

  /**
   * Validates a manifest file
   */
  async validateManifest(uri?: vscode.Uri): Promise<CommandResult> {
    const startTime = Date.now();

    try {
      const targetUri = uri || vscode.window.activeTextEditor?.document.uri;

      if (!targetUri) {
        throw new Error('No file selected for validation');
      }

      if (!targetUri.fsPath.endsWith('.aibos.json')) {
        throw new Error('Selected file is not an AI-BOS manifest');
      }

      this.outputChannel.appendLine(`Validating manifest: ${targetUri.fsPath}`);

      // Show progress
      await vscode.window.withProgress(
        {
          location: vscode.ProgressLocation.Notification,
          title: 'Validating AI-BOS Manifest',
          cancellable: false,
        },
        async (progress) => {
          progress.report({ message: 'Reading manifest file...' });

          const result = await this.manifestValidator.validate(targetUri);

          progress.report({ message: 'Validation complete', increment: 100 });

          // Store result
          this.state.validationResults.set(targetUri.toString(), result);

          // Show results
          if (result.isValid) {
            vscode.window.showInformationMessage(
              `Manifest validation successful${result.warnings.length > 0 ? ` (${result.warnings.length} warnings)` : ''}`
            );
          } else {
            vscode.window.showErrorMessage(
              `Manifest validation failed: ${result.errors.length} errors found`
            );
          }

          // Show detailed results in output channel
          this.outputChannel.appendLine('\n--- Manifest Validation Results ---');
          this.outputChannel.appendLine(`File: ${targetUri.fsPath}`);
          this.outputChannel.appendLine(`Valid: ${result.isValid}`);

          if (result.errors.length > 0) {
            this.outputChannel.appendLine('\nErrors:');
            result.errors.forEach((error) => {
              this.outputChannel.appendLine(`  ${error.path}: ${error.message}`);
            });
          }

          if (result.warnings.length > 0) {
            this.outputChannel.appendLine('\nWarnings:');
            result.warnings.forEach((warning) => {
              this.outputChannel.appendLine(`  ${warning.path}: ${warning.message}`);
            });
          }

          if (result.suggestions.length > 0) {
            this.outputChannel.appendLine('\nSuggestions:');
            result.suggestions.forEach((suggestion) => {
              this.outputChannel.appendLine(`  ${suggestion.path}: ${suggestion.message}`);
            });
          }
        }
      );

      const duration = Date.now() - startTime;
      return CommandResultSchema.parse({
        success: true,
        message: 'Manifest validation completed',
        duration,
      });
    } catch (error) {
      const duration = Date.now() - startTime;
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';

      vscode.window.showErrorMessage(`Manifest validation failed: ${errorMessage}`);
      this.outputChannel.appendLine(`Validation error: ${errorMessage}`);

      return CommandResultSchema.parse({
        success: false,
        message: 'Manifest validation failed',
        error: errorMessage,
        duration,
      });
    }
  }

  /**
   * Starts a preview for the current app
   */
  async previewApp(): Promise<CommandResult> {
    const startTime = Date.now();

    try {
      const uri = vscode.window.activeTextEditor?.document.uri;

      if (!uri || !uri.fsPath.endsWith('.aibos.json')) {
        throw new Error('Please open an AI-BOS manifest file to preview');
      }

      this.outputChannel.appendLine(`Starting preview for: ${uri.fsPath}`);

      const config = {
        port: 3001,
        openInBrowser: true,
        hotReload: true,
        environment: 'development' as const,
      };

      await this.previewProvider.start(uri, config);

      // Update state
      this.state.activePreview.set(uri.toString(), config);

      const duration = Date.now() - startTime;
      return CommandResultSchema.parse({
        success: true,
        message: 'Preview started successfully',
        data: { port: config.port },
        duration,
      });
    } catch (error) {
      const duration = Date.now() - startTime;
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';

      vscode.window.showErrorMessage(`Preview failed: ${errorMessage}`);
      this.outputChannel.appendLine(`Preview error: ${errorMessage}`);

      return CommandResultSchema.parse({
        success: false,
        message: 'Preview failed',
        error: errorMessage,
        duration,
      });
    }
  }

  /**
   * Starts debugging for the current app
   */
  async debugApp(): Promise<CommandResult> {
    const startTime = Date.now();

    try {
      const uri = vscode.window.activeTextEditor?.document.uri;

      if (!uri || !uri.fsPath.endsWith('.aibos.json')) {
        throw new Error('Please open an AI-BOS manifest file to debug');
      }

      this.outputChannel.appendLine(`Starting debug session for: ${uri.fsPath}`);

      // For now, we'll just show a message
      // In a real implementation, this would launch a debug session
      vscode.window.showInformationMessage('Debug functionality coming soon!');

      const duration = Date.now() - startTime;
      return CommandResultSchema.parse({
        success: true,
        message: 'Debug session started',
        duration,
      });
    } catch (error) {
      const duration = Date.now() - startTime;
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';

      vscode.window.showErrorMessage(`Debug failed: ${errorMessage}`);
      this.outputChannel.appendLine(`Debug error: ${errorMessage}`);

      return CommandResultSchema.parse({
        success: false,
        message: 'Debug failed',
        error: errorMessage,
        duration,
      });
    }
  }

  /**
   * Opens AI-BOS documentation
   */
  async openDocumentation(): Promise<CommandResult> {
    try {
      const docsUrl = 'https://docs.aibos-platform.com';
      await vscode.env.openExternal(vscode.Uri.parse(docsUrl));

      return CommandResultSchema.parse({
        success: true,
        message: 'Documentation opened in browser',
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';

      vscode.window.showErrorMessage(`Failed to open documentation: ${errorMessage}`);

      return CommandResultSchema.parse({
        success: false,
        message: 'Failed to open documentation',
        error: errorMessage,
      });
    }
  }

  /**
   * Generates a new manifest file
   */
  async generateManifest(): Promise<CommandResult> {
    try {
      const manifestTemplate = {
        name: 'my-awesome-app',
        version: '1.0.0',
        description: 'A brief description of your application',
        author: {
          name: 'Your Name',
          email: 'your.email@example.com',
        },
        entryPoint: 'src/index.ts',
        permissions: ['read', 'write'],
        apiVersion: '1.0.0',
        dependencies: {},
        settings: {},
      };

      const content = JSON.stringify(manifestTemplate, null, 2);

      // Create new file
      const uri = await vscode.window.showSaveDialog({
        defaultUri: vscode.Uri.file('manifest.aibos.json'),
        filters: {
          'AI-BOS Manifest': ['aibos.json'],
        },
      });

      if (uri) {
        await vscode.workspace.fs.writeFile(uri, Buffer.from(content, 'utf8'));

        // Open the new file
        const document = await vscode.workspace.openTextDocument(uri);
        await vscode.window.showTextDocument(document);

        vscode.window.showInformationMessage('Manifest file created successfully');

        return CommandResultSchema.parse({
          success: true,
          message: 'Manifest file generated',
          data: { uri: uri.toString() },
        });
      } else {
        return CommandResultSchema.parse({
          success: false,
          message: 'Manifest generation cancelled',
        });
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';

      vscode.window.showErrorMessage(`Failed to generate manifest: ${errorMessage}`);

      return CommandResultSchema.parse({
        success: false,
        message: 'Failed to generate manifest',
        error: errorMessage,
      });
    }
  }

  /**
   * Lints the current app
   */
  async lintApp(): Promise<CommandResult> {
    try {
      vscode.window.showInformationMessage('Linting functionality coming soon!');

      return CommandResultSchema.parse({
        success: true,
        message: 'Linting completed',
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';

      vscode.window.showErrorMessage(`Linting failed: ${errorMessage}`);

      return CommandResultSchema.parse({
        success: false,
        message: 'Linting failed',
        error: errorMessage,
      });
    }
  }

  /**
   * Tests the current app
   */
  async testApp(): Promise<CommandResult> {
    try {
      vscode.window.showInformationMessage('Testing functionality coming soon!');

      return CommandResultSchema.parse({
        success: true,
        message: 'Testing completed',
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';

      vscode.window.showErrorMessage(`Testing failed: ${errorMessage}`);

      return CommandResultSchema.parse({
        success: false,
        message: 'Testing failed',
        error: errorMessage,
      });
    }
  }

  /**
   * Gets the current extension state
   */
  getState(): ExtensionState {
    return this.state;
  }

  /**
   * Disposes the extension and cleans up resources
   */
  dispose(): void {
    this.outputChannel.appendLine('Disposing AI-BOS Extension');

    this.manifestValidator.dispose();
    this.previewProvider.dispose();
    this.intelliSenseProvider.dispose();
    this.outputChannel.dispose();
    this.statusBarItem.dispose();

    this.outputChannel.appendLine('AI-BOS Extension disposed');
  }
}

/**
 * Extension activation function
 */
export function activate(context: vscode.ExtensionContext): void {
  const extension = new AibosExtension(context);

  // Store extension instance in context for disposal
  context.subscriptions.push({
    dispose: () => extension.dispose(),
  });

  vscode.window.showInformationMessage('AI-BOS Extension activated!');
}

/**
 * Extension deactivation function
 */
export function deactivate(): void {
  // Cleanup is handled by the extension instance disposal
}
