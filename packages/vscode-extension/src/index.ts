// Main extension exports
export { activate, deactivate } from './extension';
export { AibosExtension } from './extension';

// Provider exports
export { ManifestValidator } from './ManifestValidator';
export { PreviewProvider } from './PreviewProvider';
export { IntelliSenseProvider } from './IntelliSenseProvider';

// Type exports
export type {
  ExtensionConfig,
  ManifestValidationResult,
  PreviewConfig,
  DebugConfig,
  IntelliSenseProvider as IntelliSenseProviderType,
  LanguageServer,
  ExtensionContext,
  CommandResult,
  WorkspaceInfo,
  FileSystem,
  ExtensionState,
  ManifestValidationEvent,
  PreviewEvent,
  DebugEvent,
  ManifestValidator as IManifestValidator,
  PreviewProvider as IPreviewProvider,
  DebugProvider,
  IntelliSenseProviderInterface,
  Disposable,
  Uri,
  TextDocument,
  Position,
  Range,
  CompletionItem,
  Hover,
  Definition,
  Diagnostic,
  DiagnosticCollection,
  OutputChannel,
  StatusBarItem,
  Progress,
  CancellationToken,
} from './types';

// Schema exports
export {
  ExtensionConfigSchema,
  ManifestValidationResultSchema,
  PreviewConfigSchema,
  DebugConfigSchema,
  IntelliSenseProviderSchema,
  LanguageServerSchema,
  ExtensionContextSchema,
  CommandResultSchema,
  WorkspaceInfoSchema,
  FileSystemSchema,
} from './types';

// Error exports
export { ManifestValidationError, PreviewError, DebugError, IntelliSenseError } from './types';
