import { LogLevel } from './LogLevel';
import { ConsoleTransport } from './transports/ConsoleTransport';
// Main Logger class for AI-BOS
export class Logger {
  transports;
  level;
  constructor(level = LogLevel.INFO, transports = [new ConsoleTransport()]) {
    this.level = level;
    this.transports = transports;
  }
  log(level, message, context) {
    if (level < this.level) {
      return;
    }
    this.transports.forEach((transport) => {
      if (transport.isEnabled(level)) {
        transport.log(level, message, context);
      }
    });
  }
  debug(message, context) {
    this.log(LogLevel.DEBUG, message, context);
  }
  info(message, context) {
    this.log(LogLevel.INFO, message, context);
  }
  warn(message, context) {
    this.log(LogLevel.WARN, message, context);
  }
  error(message, context) {
    this.log(LogLevel.ERROR, message, context);
  }
  addTransport(transport) {
    this.transports.push(transport);
  }
  removeTransport(name) {
    this.transports = this.transports.filter((t) => t.name !== name);
  }
  setLevel(level) {
    this.level = level;
  }
  async destroy() {
    await Promise.all(this.transports.filter((t) => t.destroy).map((t) => t.destroy()));
  }
}
//# sourceMappingURL=Logger.js.map
