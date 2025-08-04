export declare enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3,
}
export declare const LOG_LEVEL_NAMES: Record<LogLevel, string>;
export declare function isLogLevelEnabled(currentLevel: LogLevel, messageLevel: LogLevel): boolean;
//# sourceMappingURL=LogLevel.d.ts.map
