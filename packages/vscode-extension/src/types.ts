import { z } from 'zod';
import * as vscode from 'vscode';

// Extension Configuration Schema
export const ExtensionConfigSchema = z.object({
  platformUrl: z.string().url().default('http://localhost:3000'),
  apiKey: z.string().optional(),
  autoValidate: z.boolean().default(true),
  showIntelliSense: z.boolean().default(true),
  debugMode: z.boolean().default(false),
});

export type ExtensionConfig = z.infer<typeof ExtensionConfigSchema>;

// Manifest Validation Result Schema
export const ManifestValidationResultSchema = z.object({
  isValid: z.boolean(),
  errors: z.array(
    z.object({
      path: z.string(),
      message: z.string(),
      severity: z.enum(['error', 'warning', 'info']),
      line: z.number().optional(),
      column: z.number().optional(),
    })
  ),
  warnings: z.array(
    z.object({
      path: z.string(),
      message: z.string(),
      line: z.number().optional(),
      column: z.number().optional(),
    })
  ),
  suggestions: z.array(
    z.object({
      path: z.string(),
      message: z.string(),
      code: z.string().optional(),
    })
  ),
});

export type ManifestValidationResult = z.infer<typeof ManifestValidationResultSchema>;

// Preview Configuration Schema
export const PreviewConfigSchema = z.object({
  port: z.number().default(3001),
  openInBrowser: z.boolean().default(true),
  hotReload: z.boolean().default(true),
  environment: z.enum(['development', 'staging', 'production']).default('development'),
});

export type PreviewConfig = z.infer<typeof PreviewConfigSchema>;

// Debug Configuration Schema
export const DebugConfigSchema = z.object({
  port: z.number().default(9229),
  breakOnStart: z.boolean().default(false),
  showDebugConsole: z.boolean().default(true),
  logLevel: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
});

export type DebugConfig = z.infer<typeof DebugConfigSchema>;

// IntelliSense Provider Schema
export const IntelliSenseProviderSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  triggerCharacters: z.array(z.string()).default([]),
  completionItems: z.array(
    z.object({
      label: z.string(),
      kind: z.number(),
      detail: z.string().optional(),
      documentation: z.string().optional(),
      insertText: z.string(),
      sortText: z.string().optional(),
    })
  ),
});

export type IntelliSenseProvider = z.infer<typeof IntelliSenseProviderSchema>;

// Language Server Schema
export const LanguageServerSchema = z.object({
  id: z.string(),
  name: z.string(),
  version: z.string(),
  capabilities: z.object({
    hover: z.boolean().default(true),
    completion: z.boolean().default(true),
    definition: z.boolean().default(true),
    references: z.boolean().default(true),
    diagnostics: z.boolean().default(true),
  }),
  commands: z.array(z.string()).default([]),
});

export type LanguageServer = z.infer<typeof LanguageServerSchema>;

// Extension Context Schema
export const ExtensionContextSchema = z.object({
  extensionPath: z.string(),
  globalState: z.any(),
  workspaceState: z.any(),
  subscriptions: z.array(
    z.object({
      dispose: z.function(),
    })
  ),
  asAbsolutePath: z.function().args(z.string()).returns(z.string()),
  storagePath: z.string().optional(),
  globalStoragePath: z.string(),
  logPath: z.string(),
  extensionUri: z.instanceof(vscode.Uri),
  environmentVariableCollection: z.any(),
});

export type ExtensionContext = z.infer<typeof ExtensionContextSchema>;

// Command Result Schema
export const CommandResultSchema = z.object({
  success: z.boolean(),
  message: z.string(),
  data: z.any().optional(),
  error: z.string().optional(),
  duration: z.number().optional(),
});

export type CommandResult = z.infer<typeof CommandResultSchema>;

// Workspace Info Schema
export const WorkspaceInfoSchema = z.object({
  rootPath: z.string().optional(),
  workspaceFolders: z
    .array(
      z.object({
        uri: z.instanceof(vscode.Uri),
        name: z.string(),
        index: z.number(),
      })
    )
    .optional(),
  isTrusted: z.boolean(),
});

export type WorkspaceInfo = z.infer<typeof WorkspaceInfoSchema>;

// File System Schema
export const FileSystemSchema = z.object({
  uri: z.instanceof(vscode.Uri),
  name: z.string(),
  isDirectory: z.boolean(),
  isFile: z.boolean(),
  size: z.number().optional(),
  mtime: z.number().optional(),
});

export type FileSystem = z.infer<typeof FileSystemSchema>;

// Error Types
export class ManifestValidationError extends Error {
  constructor(
    message: string,
    public readonly path: string,
    public readonly line?: number,
    public readonly column?: number
  ) {
    super(message);
    this.name = 'ManifestValidationError';
  }
}

export class PreviewError extends Error {
  constructor(
    message: string,
    public readonly config: PreviewConfig
  ) {
    super(message);
    this.name = 'PreviewError';
  }
}

export class DebugError extends Error {
  constructor(
    message: string,
    public readonly config: DebugConfig
  ) {
    super(message);
    this.name = 'DebugError';
  }
}

export class IntelliSenseError extends Error {
  constructor(
    message: string,
    public readonly provider: IntelliSenseProvider
  ) {
    super(message);
    this.name = 'IntelliSenseError';
  }
}

// Event Types
export interface ManifestValidationEvent {
  uri: vscode.Uri;
  result: ManifestValidationResult;
  timestamp: number;
}

export interface PreviewEvent {
  uri: vscode.Uri;
  config: PreviewConfig;
  status: 'starting' | 'started' | 'stopped' | 'error';
  timestamp: number;
}

export interface DebugEvent {
  uri: vscode.Uri;
  config: DebugConfig;
  status: 'starting' | 'started' | 'stopped' | 'error';
  timestamp: number;
}

// Provider Interfaces
export interface ManifestValidator {
  validate(uri: vscode.Uri): Promise<ManifestValidationResult>;
  validateContent(content: string): Promise<ManifestValidationResult>;
}

export interface PreviewProvider {
  start(uri: vscode.Uri, config: PreviewConfig): Promise<void>;
  stop(uri: vscode.Uri): Promise<void>;
  getStatus(uri: vscode.Uri): Promise<'starting' | 'started' | 'stopped' | 'error'>;
}

export interface DebugProvider {
  start(uri: vscode.Uri, config: DebugConfig): Promise<void>;
  stop(uri: vscode.Uri): Promise<void>;
  getStatus(uri: vscode.Uri): Promise<'starting' | 'started' | 'stopped' | 'error'>;
}

export interface IntelliSenseProviderInterface {
  provideCompletions(
    document: vscode.TextDocument,
    position: vscode.Position,
    token: vscode.CancellationToken
  ): Promise<vscode.CompletionItem[]>;

  provideHover(
    document: vscode.TextDocument,
    position: vscode.Position,
    token: vscode.CancellationToken
  ): Promise<vscode.Hover | undefined>;

  provideDefinition(
    document: vscode.TextDocument,
    position: vscode.Position,
    token: vscode.CancellationToken
  ): Promise<vscode.Definition | undefined>;
}

// Extension State
export interface ExtensionState {
  config: ExtensionConfig;
  activePreview: Map<string, PreviewConfig>;
  activeDebug: Map<string, DebugConfig>;
  validationResults: Map<string, ManifestValidationResult>;
  intelliSenseProviders: Map<string, IntelliSenseProviderInterface>;
}

// Utility Types
export type Disposable = vscode.Disposable;
export type Uri = vscode.Uri;
export type TextDocument = vscode.TextDocument;
export type Position = vscode.Position;
export type Range = vscode.Range;
export type CompletionItem = vscode.CompletionItem;
export type Hover = vscode.Hover;
export type Definition = vscode.Definition;
export type Diagnostic = vscode.Diagnostic;
export type DiagnosticCollection = vscode.DiagnosticCollection;
export type OutputChannel = vscode.OutputChannel;
export type StatusBarItem = vscode.StatusBarItem;
export type Progress = vscode.Progress<{ message?: string; increment?: number }>;
export type CancellationToken = vscode.CancellationToken;
