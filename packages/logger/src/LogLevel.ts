// Log levels for AI-BOS logger

export enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3,
}

export const LOG_LEVEL_NAMES: Record<LogLevel, string> = {
  [LogLevel.DEBUG]: 'debug',
  [LogLevel.INFO]: 'info',
  [LogLevel.WARN]: 'warn',
  [LogLevel.ERROR]: 'error',
};

export function isLogLevelEnabled(currentLevel: LogLevel, messageLevel: LogLevel): boolean {
  return messageLevel >= currentLevel;
}
