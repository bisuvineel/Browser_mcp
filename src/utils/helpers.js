/**
 * Utility helper functions for Selenium MCP server
 * Provides common patterns, validation, and retry mechanisms with performance optimizations
 */

import pkg from 'selenium-webdriver'
import { ValidationError } from './errors.js'
const { By } = pkg

// Cache for parsed locators to improve performance
const locatorCache = new Map()
const CACHE_SIZE_LIMIT = 1000

// Precompiled regex patterns for better performance
const URL_PATTERN = /^https?:\/\//
const FILENAME_UNSAFE_CHARS = /[^a-zA-Z0-9.-]/g
const CONSECUTIVE_UNDERSCORES = /_+/g
const LEADING_TRAILING_UNDERSCORES = /^_|_$/g

/**
 * Locator strategy mappings for better performance
 */
const LOCATOR_STRATEGIES = {
  css: By.css,
  xpath: By.xpath,
  id: By.id,
  name: By.name,
  class: By.className,
  classname: By.className,
  tag: By.tagName,
  tagname: By.tagName,
  linktext: By.linkText,
  partiallinktext: By.partialLinkText
}

/**
 * Validates and converts locator string to Selenium By object with caching
 * @param {string} locator - The locator string (css:selector, xpath://path, id:elementId, etc.)
 * @returns {By} Selenium By object
 * @throws {ValidationError} If locator format is invalid
 */
export function parseLocator(locator) {
  if (!locator || typeof locator !== 'string') {
    throw new ValidationError('Locator must be a non-empty string')
  }

  // Check cache first
  if (locatorCache.has(locator)) {
    return locatorCache.get(locator)
  }

  let byObject
  const colonIndex = locator.indexOf(':')

  if (colonIndex === -1) {
    // Default to CSS selector if no prefix
    byObject = By.css(locator)
  } else {
    const strategy = locator.substring(0, colonIndex).toLowerCase()
    const value = locator.substring(colonIndex + 1)

    if (!value.trim()) {
      throw new ValidationError(`Empty locator value for strategy: ${strategy}`)
    }

    const strategyFunction = LOCATOR_STRATEGIES[strategy]
    if (!strategyFunction) {
      throw new ValidationError(`Unsupported locator strategy: ${strategy}`)
    }

    byObject = strategyFunction(value)
  }

  // Cache the result (with size limit)
  if (locatorCache.size >= CACHE_SIZE_LIMIT) {
    const firstKey = locatorCache.keys().next().value
    locatorCache.delete(firstKey)
  }
  locatorCache.set(locator, byObject)

  return byObject
}

/**
 * Enhanced parameter validation with detailed error messages
 * @param {Object} params - Parameters to validate
 * @param {Object} schema - Validation schema
 * @throws {ValidationError} If validation fails
 */
export function validateParams(params, schema) {
  if (!params || typeof params !== 'object') {
    throw new ValidationError('Parameters must be an object')
  }

  const errors = []

  for (const [key, rules] of Object.entries(schema)) {
    const value = params[key]

    try {
      validateSingleParam(key, value, rules)
    } catch (error) {
      errors.push(error.message)
    }
  }

  if (errors.length > 0) {
    throw new ValidationError(`Validation failed: ${errors.join('; ')}`)
  }
}

/**
 * Validate a single parameter
 * @private
 */
function validateSingleParam(key, value, rules) {
  if (rules.required && (value === undefined || value === null)) {
    throw new ValidationError(`Missing required parameter: ${key}`)
  }

  if (value === undefined || value === null) return

  // Type validation
  if (rules.type && typeof rules.type === 'string') {
    const actualType = typeof value
    if (actualType !== rules.type) {
      throw new ValidationError(`Parameter ${key} must be of type ${rules.type}, got ${actualType}`)
    }
  }

  // Enum validation
  if (rules.enum && !rules.enum.includes(value)) {
    throw new ValidationError(`Parameter ${key} must be one of: ${rules.enum.join(', ')}`)
  }

  // Range validation
  if (typeof value === 'number') {
    if (rules.min !== undefined && value < rules.min) {
      throw new ValidationError(`Parameter ${key} must be at least ${rules.min}`)
    }
    if (rules.max !== undefined && value > rules.max) {
      throw new ValidationError(`Parameter ${key} must be at most ${rules.max}`)
    }
  }

  // Pattern validation
  if (rules.pattern && !rules.pattern.test(value)) {
    throw new ValidationError(`Parameter ${key} does not match required pattern`)
  }

  // URL validation
  if (rules.isUrl && !isValidUrl(value)) {
    throw new ValidationError(`Parameter ${key} must be a valid URL`)
  }
}

/**
 * Fast URL validation
 * @param {string} url - URL to validate
 * @returns {boolean} True if valid URL
 */
export function isValidUrl(url) {
  return typeof url === 'string' && URL_PATTERN.test(url)
}

/**
 * Enhanced retry mechanism with exponential backoff and jitter
 * @param {Function} operation - Async function to retry
 * @param {number} maxAttempts - Maximum retry attempts
 * @param {number} baseDelay - Base delay between retries in milliseconds
 * @param {Function} shouldRetry - Optional function to determine if error should trigger retry
 * @returns {Promise} Result of the operation
 */
export async function retry(operation, maxAttempts = 3, baseDelay = 1000, shouldRetry = null) {
  let lastError

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await operation()
    } catch (error) {
      lastError = error

      // Check if we should retry this error
      if (shouldRetry && !shouldRetry(error)) {
        throw error
      }

      // Don't retry on last attempt
      if (attempt === maxAttempts) {
        break
      }

      // Exponential backoff with jitter
      const delay = baseDelay * Math.pow(2, attempt - 1) + Math.random() * 100
      await sleep(delay)
    }
  }

  throw lastError
}

/**
 * Sleep utility function
 * @param {number} ms - Milliseconds to sleep
 * @returns {Promise} Promise that resolves after the delay
 */
export function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

/**
 * Generates optimized timestamp string for filenames
 * @returns {string} Timestamp in YYYYMMDD_HHMMSS format
 */
export function getTimestamp() {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  const hours = String(now.getHours()).padStart(2, '0')
  const minutes = String(now.getMinutes()).padStart(2, '0')
  const seconds = String(now.getSeconds()).padStart(2, '0')

  return `${year}${month}${day}_${hours}${minutes}${seconds}`
}

/**
 * Optimized filename sanitization
 * @param {string} filename - Original filename
 * @returns {string} Sanitized filename
 */
export function sanitizeFilename(filename) {
  if (!filename || typeof filename !== 'string') {
    return 'unnamed'
  }

  return (
    filename
      .replace(FILENAME_UNSAFE_CHARS, '_')
      .replace(CONSECUTIVE_UNDERSCORES, '_')
      .replace(LEADING_TRAILING_UNDERSCORES, '')
      .substring(0, 100) || // Limit length
    'unnamed'
  )
}

/**
 * Creates a timeout wrapper for async operations with AbortController
 * @param {Promise} promise - Promise to wrap
 * @param {number} timeoutMs - Timeout in milliseconds
 * @param {string} errorMessage - Error message on timeout
 * @returns {Promise} Wrapped promise with timeout
 */
export function withTimeout(promise, timeoutMs, errorMessage = 'Operation timed out') {
  let timeoutId

  const timeoutPromise = new Promise((_resolve, reject) => {
    timeoutId = setTimeout(() => {
      reject(new Error(errorMessage))
    }, timeoutMs)
  })

  return Promise.race([promise.finally(() => clearTimeout(timeoutId)), timeoutPromise])
}

/**
 * Optimized browser capabilities formatting
 * @param {Object} capabilities - WebDriver capabilities
 * @returns {string} Formatted string
 */
export function formatCapabilities(capabilities) {
  if (!capabilities || typeof capabilities.get !== 'function') {
    return 'Unknown capabilities'
  }

  const browserName = capabilities.get('browserName') || 'unknown'
  const browserVersion = capabilities.get('browserVersion') || 'unknown'
  const platformName = capabilities.get('platformName') || 'unknown'

  return `${browserName} ${browserVersion} on ${platformName}`
}

/**
 * Enhanced error classification for retry logic
 * @param {Error} error - The error to check
 * @returns {boolean} True if operation should be retried
 */
export function shouldRetryOnError(error) {
  if (!error) return false

  const errorMessage = error.message?.toLowerCase() || ''
  const errorName = error.name?.toLowerCase() || ''

  // Network and temporary errors
  const retryablePatterns = [
    'stale element reference',
    'element not interactable',
    'timeout',
    'connection refused',
    'network error',
    'element click intercepted',
    'element not found',
    'session not created'
  ]

  return retryablePatterns.some(pattern => errorMessage.includes(pattern) || errorName.includes(pattern))
}

/**
 * Optimized operation logging with levels
 * @param {string} operation - Operation name
 * @param {Object} params - Operation parameters
 * @param {string} level - Log level (info, success, error, warning)
 */
export function logOperation(operation, params = {}, level = 'info') {
  const timestamp = new Date().toISOString()
  const paramsStr = Object.keys(params).length > 0 ? JSON.stringify(params, null, 0) : 'none'

  // Only log in development or when explicitly enabled
  if (process.env.NODE_ENV === 'development' || process.env.SELENIUM_DEBUG) {
    const prefix = level === 'error' ? 'ERROR' : level === 'warning' ? 'WARN' : level === 'success' ? 'SUCCESS' : 'INFO'

    console.log(`[${timestamp}] ${prefix} ${operation}: ${paramsStr}`)
  }
}

/**
 * Debounce function to limit operation frequency
 * @param {Function} func - Function to debounce
 * @param {number} wait - Wait time in milliseconds
 * @returns {Function} Debounced function
 */
export function debounce(func, wait) {
  let timeout
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout)
      func(...args)
    }
    clearTimeout(timeout)
    timeout = setTimeout(later, wait)
  }
}

/**
 * Memoization helper for expensive operations
 * @param {Function} fn - Function to memoize
 * @param {number} maxSize - Maximum cache size
 * @returns {Function} Memoized function
 */
export function memoize(fn, maxSize = 100) {
  const cache = new Map()

  return function memoized(...args) {
    const key = JSON.stringify(args)

    if (cache.has(key)) {
      return cache.get(key)
    }

    const result = fn.apply(this, args)

    if (cache.size >= maxSize) {
      const firstKey = cache.keys().next().value
      cache.delete(firstKey)
    }

    cache.set(key, result)
    return result
  }
}
