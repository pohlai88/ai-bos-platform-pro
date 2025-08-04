import { LogLevel } from './LogLevel';
import { TransportStrategy } from './transports/TransportStrategy';
export declare class Logger {
  private transports;
  private level;
  constructor(level?: LogLevel, transports?: TransportStrategy[]);
  log(level: LogLevel, message: string, context?: Record<string, unknown>): void;
  debug(message: string, context?: Record<string, unknown>): void;
  info(message: string, context?: Record<string, unknown>): void;
  warn(message: string, context?: Record<string, unknown>): void;
  error(message: string, context?: Record<string, unknown>): void;
  addTransport(transport: TransportStrategy): void;
  removeTransport(name: string): void;
  setLevel(level: LogLevel): void;
  destroy(): Promise<void>;
}
//# sourceMappingURL=Logger.d.ts.map
