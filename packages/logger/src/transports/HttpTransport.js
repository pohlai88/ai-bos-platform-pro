import { LogLevel } from '../LogLevel';
// HTTP transport for AI-BOS logger (placeholder for Phase 1)
export class HttpTransport {
  name = 'http';
  enabledLevels;
  endpoint;
  constructor(enabledLevels = [LogLevel.ERROR], endpoint) {
    this.enabledLevels = new Set(enabledLevels);
    if (endpoint) {
      this.endpoint = endpoint;
    }
  }
  log(level, message, context) {
    if (!this.isEnabled(level)) {
      return;
    }
    // TODO: Implement HTTP transport in Phase 2
    // For now, just pass through to console
    const timestamp = new Date().toISOString();
    const logEntry = {
      timestamp,
      level,
      message,
      transport: 'http',
      ...context,
    };
    if (this.endpoint) {
      logEntry['endpoint'] = this.endpoint;
    }
    console.log(JSON.stringify(logEntry));
  }
  isEnabled(level) {
    return this.enabledLevels.has(level);
  }
}
//# sourceMappingURL=HttpTransport.js.map
