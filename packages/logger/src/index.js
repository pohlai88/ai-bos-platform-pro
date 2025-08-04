// Multi-transport logging utility for AI-BOS
export * from './Logger';
export * from './LogLevel';
export * from './transports';
// Default logger instance
import { Logger } from './Logger';
import { LogLevel } from './LogLevel';
export const logger = new Logger(LogLevel.INFO);
//# sourceMappingURL=index.js.map
