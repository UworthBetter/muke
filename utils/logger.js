/**
 * 简单的日志工具
 */

class Logger {
  constructor(pageName) {
    this.pageName = pageName || 'Unknown'
  }

  info(message, ...args) {
    console.log(`[${this.pageName}] ${message}`, ...args)
  }

  warn(message, ...args) {
    console.warn(`[${this.pageName}] ${message}`, ...args)
  }

  error(message, ...args) {
    console.error(`[${this.pageName}] ${message}`, ...args)
  }

  debug(message, ...args) {
    // 在微信小程序环境中，默认启用debug日志
    console.debug(`[${this.pageName}] ${message}`, ...args)
  }
}

class LoggerFactory {
  static createPageLogger(pageName) {
    return new Logger(pageName)
  }
}

module.exports = { Logger, createPageLogger: LoggerFactory.createPageLogger }