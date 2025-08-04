import { LogLevel } from '../LogLevel';
import { TransportStrategy } from './TransportStrategy';
export declare class FileTransport implements TransportStrategy {
  name: string;
  private enabledLevels;
  constructor(enabledLevels?: LogLevel[]);
  log(level: LogLevel, message: string, context?: Record<string, unknown>): void;
  isEnabled(level: LogLevel): boolean;
}
//# sourceMappingURL=FileTransport.d.ts.map
