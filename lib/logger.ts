/**
 * 📝 LOGGER HELPERS
 *
 * Contextual logging for API routes
 * Prevents unsafe logging practices
 */

/**
 * Contextual logger for API routes
 */
export class Logger {
  /**
   * Log error with route context
   */
  static error(route: string, error: unknown): void {
    const _timestamp = new Date().toISOString();
    const _errorMessage = error instanceof Error ? error.message : String(error);
    const _stack = error instanceof Error ? error._stack : undefined;

    logger.error(`[${timestamp}] [ERROR] [${route}]`, {
      message: errorMessage,
      stack,
      timestamp,
    });
  }

  /**
   * Log info with route context
   */
  static info(route: string, message: string, data?: unknown): void {
    const _timestamp = new Date().toISOString();
    logger.log(`[${timestamp}] [INFO] [${route}]`, {
      message,
      data,
      timestamp,
    });
  }

  /**
   * Log warning with route context
   */
  static warn(route: string, message: string, data?: unknown): void {
    const _timestamp = new Date().toISOString();
    logger.warn(`[${timestamp}] [WARN] [${route}]`, {
      message,
      data,
      timestamp,
    });
  }

  /**
   * Log debug with route context (development only)
   */
  static debug(route: string, message: string, data?: unknown): void {
    if (process.env.NODE_ENV === 'development') {
      const _timestamp = new Date().toISOString();
      logger.debug(`[${timestamp}] [DEBUG] [${route}]`, {
        message,
        data,
        timestamp,
      });
    }
  }

  /**
   * Log API request with context
   */
  static request(route: string, method: string, data?: unknown): void {
    this.info(`${route}/${method}`, 'Request received', data);
  }

  /**
   * Log API response with context
   */
  static response(route: string, method: string, status: number, data?: unknown): void {
    this.info(`${route}/${method}`, `Response sent (${status})`, data);
  }
}
