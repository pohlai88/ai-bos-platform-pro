import { LogLevel } from '../LogLevel';
import { TransportStrategy } from './TransportStrategy';
export declare class HttpTransport implements TransportStrategy {
  name: string;
  private enabledLevels;
  private endpoint?;
  constructor(enabledLevels?: LogLevel[], endpoint?: string);
  log(level: LogLevel, message: string, context?: Record<string, unknown>): void;
  isEnabled(level: LogLevel): boolean;
}
//# sourceMappingURL=HttpTransport.d.ts.map
