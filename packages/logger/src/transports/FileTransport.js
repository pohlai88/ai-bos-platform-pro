import { LogLevel } from '../LogLevel';
// File transport for AI-BOS logger (placeholder for Phase 1)
export class FileTransport {
  name = 'file';
  enabledLevels;
  constructor(enabledLevels = [LogLevel.INFO, LogLevel.WARN, LogLevel.ERROR]) {
    this.enabledLevels = new Set(enabledLevels);
  }
  log(level, message, context) {
    if (!this.isEnabled(level)) {
      return;
    }
    // TODO: Implement file writing in Phase 2
    // For now, just pass through to console
    const timestamp = new Date().toISOString();
    const logEntry = {
      timestamp,
      level,
      message,
      transport: 'file',
      ...context,
    };
    console.log(JSON.stringify(logEntry));
  }
  isEnabled(level) {
    return this.enabledLevels.has(level);
  }
}
//# sourceMappingURL=FileTransport.js.map
