// Log levels for AI-BOS logger
export var LogLevel;
(function (LogLevel) {
  LogLevel[(LogLevel['DEBUG'] = 0)] = 'DEBUG';
  LogLevel[(LogLevel['INFO'] = 1)] = 'INFO';
  LogLevel[(LogLevel['WARN'] = 2)] = 'WARN';
  LogLevel[(LogLevel['ERROR'] = 3)] = 'ERROR';
})(LogLevel || (LogLevel = {}));
export const LOG_LEVEL_NAMES = {
  [LogLevel.DEBUG]: 'debug',
  [LogLevel.INFO]: 'info',
  [LogLevel.WARN]: 'warn',
  [LogLevel.ERROR]: 'error',
};
export function isLogLevelEnabled(currentLevel, messageLevel) {
  return messageLevel >= currentLevel;
}
//# sourceMappingURL=LogLevel.js.map
