/**
 * Custom error classes for Browser MCP server
 * Provides specific error types for different failure scenarios
 */

/**
 * Base error class for all Browser MCP operations
 */
export class BrowserMCPError extends Error {
  constructor(message, code, details = {}) {
    super(message)
    this.name = this.constructor.name
    this.code = code
    this.details = details
    this.timestamp = new Date().toISOString()
    Error.captureStackTrace(this, this.constructor)
  }

  toJSON() {
    return {
      name: this.name,
      message: this.message,
      code: this.code,
      details: this.details,
      timestamp: this.timestamp,
      stack: this.stack
    }
  }
}

/**
 * Error thrown when browser operations fail
 */
export class BrowserError extends BrowserMCPError {
  constructor(message, details = {}) {
    super(message, 'BROWSER_ERROR', details)
  }
}

/**
 * Error thrown when element operations fail
 */
export class ElementError extends BrowserMCPError {
  constructor(message, details = {}) {
    super(message, 'ELEMENT_ERROR', details)
  }
}

/**
 * Error thrown when navigation operations fail
 */
export class NavigationError extends BrowserMCPError {
  constructor(message, details = {}) {
    super(message, 'NAVIGATION_ERROR', details)
  }
}

/**
 * Error thrown when timeout operations fail
 */
export class TimeoutError extends BrowserMCPError {
  constructor(message, details = {}) {
    super(message, 'TIMEOUT_ERROR', details)
  }
}

/**
 * Error thrown when validation fails
 */
export class ValidationError extends BrowserMCPError {
  constructor(message, details = {}) {
    super(message, 'VALIDATION_ERROR', details)
  }
}

/**
 * Error thrown when configuration is invalid
 */
export class ConfigurationError extends BrowserMCPError {
  constructor(message, details = {}) {
    super(message, 'CONFIGURATION_ERROR', details)
  }
}

/**
 * Error thrown when WebDriver initialization fails
 */
export class WebDriverError extends BrowserMCPError {
  constructor(message, details = {}) {
    super(message, 'WEBDRIVER_ERROR', details)
  }
}

/**
 * Error thrown when screenshot operations fail
 */
export class ScreenshotError extends BrowserMCPError {
  constructor(message, details = {}) {
    super(message, 'SCREENSHOT_ERROR', details)
  }
}

/**
 * Maps Selenium WebDriver errors to our custom error types
 */
export function mapSeleniumError(error, context = {}) {
  const message = error.message || 'Unknown Selenium error'
  const details = { originalError: error.name, context }

  if (error.name === 'NoSuchElementError') {
    return new ElementError(`Element not found: ${message}`, details)
  }

  if (error.name === 'TimeoutError' || error.name === 'ScriptTimeoutError') {
    return new TimeoutError(`Operation timed out: ${message}`, details)
  }

  if (error.name === 'InvalidElementStateError') {
    return new ElementError(`Invalid element state: ${message}`, details)
  }

  if (error.name === 'ElementNotInteractableError') {
    return new ElementError(`Element not interactable: ${message}`, details)
  }

  if (error.name === 'StaleElementReferenceError') {
    return new ElementError(`Stale element reference: ${message}`, details)
  }

  if (error.name === 'WebDriverError' || error.name === 'SessionNotCreatedError') {
    return new WebDriverError(`WebDriver error: ${message}`, details)
  }

  if (error.name === 'InvalidSelectorError') {
    return new ValidationError(`Invalid selector: ${message}`, details)
  }

  // Default to generic Browser MCP error
  return new BrowserMCPError(`Selenium error: ${message}`, 'SELENIUM_ERROR', details)
}
