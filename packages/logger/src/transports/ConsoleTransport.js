import { LogLevel } from '../LogLevel';
// Console transport for AI-BOS logger
export class ConsoleTransport {
  name = 'console';
  enabledLevels;
  constructor(enabledLevels = [LogLevel.INFO, LogLevel.WARN, LogLevel.ERROR]) {
    this.enabledLevels = new Set(enabledLevels);
  }
  log(level, message, context) {
    if (!this.isEnabled(level)) {
      return;
    }
    const timestamp = new Date().toISOString();
    const logEntry = {
      timestamp,
      level,
      message,
      ...context,
    };
    switch (level) {
      case LogLevel.DEBUG:
        console.debug(logEntry);
        break;
      case LogLevel.INFO:
        console.info(logEntry);
        break;
      case LogLevel.WARN:
        console.warn(logEntry);
        break;
      case LogLevel.ERROR:
        console.error(logEntry);
        break;
    }
  }
  isEnabled(level) {
    return this.enabledLevels.has(level);
  }
}
//# sourceMappingURL=ConsoleTransport.js.map
