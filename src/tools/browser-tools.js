/**
 * Browser management tools for Selenium MCP server
 * Handles browser lifecycle, window management, and advanced actions
 */

import { validateParams } from '../utils/helpers.js'

/**
 * Tool definitions for browser management operations
 */
export const browserTools = {
  open_browser: {
    name: 'open_browser',
    description: 'Open a new browser instance with specified configuration',
    inputSchema: {
      type: 'object',
      properties: {
        browser: {
          type: 'string',
          enum: ['chrome', 'firefox', 'edge'],
          description: 'Browser type to open (default: chrome)'
        },
        headless: {
          type: 'boolean',
          description: 'Run browser in headless mode (default: false)'
        },
        width: {
          type: 'number',
          description: 'Browser window width (default: 1920)',
          minimum: 400
        },
        height: {
          type: 'number',
          description: 'Browser window height (default: 1080)',
          minimum: 300
        }
      },
      required: []
    }
  },

  close_browser: {
    name: 'close_browser',
    description: 'Close the current browser instance',
    inputSchema: {
      type: 'object',
      properties: {},
      required: []
    }
  },

  set_window_size: {
    name: 'set_window_size',
    description: 'Set the browser window size',
    inputSchema: {
      type: 'object',
      properties: {
        width: {
          type: 'number',
          description: 'Window width in pixels',
          minimum: 400
        },
        height: {
          type: 'number',
          description: 'Window height in pixels',
          minimum: 300
        }
      },
      required: ['width', 'height']
    }
  },

  switch_window: {
    name: 'switch_window',
    description: 'Switch to a different browser window or tab',
    inputSchema: {
      type: 'object',
      properties: {
        windowHandle: {
          type: 'string',
          description: 'Window handle to switch to'
        },
        windowIndex: {
          type: 'number',
          description: 'Window index to switch to (0-based)',
          minimum: 0
        }
      },
      required: []
    }
  },

  take_screenshot: {
    name: 'take_screenshot',
    description: 'Take a screenshot of the current page',
    inputSchema: {
      type: 'object',
      properties: {
        filename: {
          type: 'string',
          description: 'Optional filename for the screenshot (will be saved to screenshots folder)'
        }
      },
      required: []
    }
  },

  execute_script: {
    name: 'execute_script',
    description: 'Execute JavaScript code in the browser',
    inputSchema: {
      type: 'object',
      properties: {
        script: {
          type: 'string',
          description: 'JavaScript code to execute'
        },
        args: {
          type: 'array',
          description: 'Arguments to pass to the script',
          items: {}
        }
      },
      required: ['script']
    }
  },

  scroll_to_element: {
    name: 'scroll_to_element',
    description: 'Scroll the page to bring an element into view',
    inputSchema: {
      type: 'object',
      properties: {
        locator: {
          type: 'string',
          description: 'Element locator to scroll to'
        }
      },
      required: ['locator']
    }
  },

  hover_over: {
    name: 'hover_over',
    description: 'Hover the mouse over an element',
    inputSchema: {
      type: 'object',
      properties: {
        locator: {
          type: 'string',
          description: 'Element locator to hover over'
        }
      },
      required: ['locator']
    }
  },

  drag_and_drop: {
    name: 'drag_and_drop',
    description: 'Drag an element from source to target location',
    inputSchema: {
      type: 'object',
      properties: {
        sourceLocator: {
          type: 'string',
          description: 'Source element locator'
        },
        targetLocator: {
          type: 'string',
          description: 'Target element locator'
        }
      },
      required: ['sourceLocator', 'targetLocator']
    }
  },

  get_network_requests: {
    name: 'get_network_requests',
    description: 'Capture and return browser network requests (XHR, Fetch, etc.) made since page load',
    inputSchema: {
      type: 'object',
      properties: {
        filterType: {
          type: 'string',
          enum: ['all', 'xhr', 'fetch', 'document', 'stylesheet', 'script', 'image'],
          description: 'Filter requests by type (default: all)'
        },
        includeResponseData: {
          type: 'boolean',
          description: 'Include response data in results (default: false)'
        },
        maxEntries: {
          type: 'number',
          description: 'Maximum number of entries to return (default: 100)',
          minimum: 1,
          maximum: 1000
        }
      },
      required: []
    }
  },

  get_console_messages: {
    name: 'get_console_messages',
    description: 'Capture and return browser console messages (logs, errors, warnings) since page load',
    inputSchema: {
      type: 'object',
      properties: {
        level: {
          type: 'string',
          enum: ['all', 'log', 'info', 'warn', 'error', 'debug'],
          description: 'Filter messages by level (default: all)'
        },
        maxEntries: {
          type: 'number',
          description: 'Maximum number of entries to return (default: 100)',
          minimum: 1,
          maximum: 1000
        },
        includeStackTrace: {
          type: 'boolean',
          description: 'Include stack trace for error messages (default: false)'
        }
      },
      required: []
    }
  }
}

/**
 * Browser management tool implementations
 */
export class BrowserTools {
  constructor(browserWrapper) {
    this.browser = browserWrapper
    this.networkRequests = []
    this.consoleMessages = []
    this.loggingEnabled = false
  }

  /**
   * Enable network and console logging
   * @private
   */
  async _enableLogging() {
    if (this.loggingEnabled) return

    try {
      // Validate browser context before injecting JavaScript
      const currentUrl = await this.browser.getCurrentUrl()
      if (!currentUrl || currentUrl === 'data:,') {
        console.warn('Cannot enable logging: no valid page loaded')
        return
      }

      // Use a function expression instead of string concatenation to prevent injection
      await this.browser.executeScript(this._getLoggingScript())
      this.loggingEnabled = true
    } catch (error) {
      console.warn('Failed to enable network/console logging:', error.message)
    }
  }

  /**
   * Get the logging script as a safe function
   * @private
   */
  _getLoggingScript() {
    return function() {
      // Network capture setup
      if (!window.__seleniumNetworkCapture) {
        window.__seleniumNetworkCapture = {
          requests: [],
          originalFetch: window.fetch,
          originalXHR: window.XMLHttpRequest,
          maxRequestsStored: 1000 // Prevent memory leaks
        }

        // Secure fetch interception
        const capture = window.__seleniumNetworkCapture
        window.fetch = function(...args) {
          const startTime = Date.now()
          const request = {
            id: 'req_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
            method: (args[1] && args[1].method) || 'GET',
            url: String(args[0]).substring(0, 2048), // Limit URL length
            timestamp: new Date().toISOString(),
            type: 'fetch',
            headers: {},
            startTime
          }

          // Safely extract headers
          if (args[1] && args[1].headers) {
            try {
              if (typeof args[1].headers.entries === 'function') {
                const headerEntries = Array.from(args[1].headers.entries())
                headerEntries.forEach(([key, value]) => {
                  if (typeof key === 'string' && typeof value === 'string') {
                    request.headers[key.substring(0, 100)] = value.substring(0, 500)
                  }
                })
              }
            } catch (e) {
              // Ignore header extraction errors
            }
          }

          return capture.originalFetch
            .apply(this, args)
            .then(response => {
              request.response = {
                status: response.status,
                statusText: response.statusText.substring(0, 100),
                duration: Date.now() - startTime
              }

              // Limit stored requests to prevent memory issues
              if (capture.requests.length >= capture.maxRequestsStored) {
                capture.requests = capture.requests.slice(-500)
              }
              capture.requests.push(request)
              return response
            })
            .catch(error => {
              request.error = String(error).substring(0, 500)
              request.duration = Date.now() - startTime

              if (capture.requests.length >= capture.maxRequestsStored) {
                capture.requests = capture.requests.slice(-500)
              }
              capture.requests.push(request)
              throw error
            })
        }

        // Secure XHR interception
        const OriginalXHR = capture.originalXHR
        window.XMLHttpRequest = function() {
          const xhr = new OriginalXHR()
          const startTime = Date.now()
          const request = {
            id: 'req_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
            method: 'GET',
            url: '',
            timestamp: new Date().toISOString(),
            type: 'xhr',
            headers: {},
            startTime
          }

          const originalOpen = xhr.open
          const originalSend = xhr.send
          const originalSetRequestHeader = xhr.setRequestHeader

          xhr.open = function(method, url) {
            request.method = String(method || 'GET').substring(0, 10)
            request.url = String(url || '').substring(0, 2048)
            return originalOpen.apply(this, arguments)
          }

          xhr.setRequestHeader = function(header, value) {
            if (typeof header === 'string' && typeof value === 'string') {
              request.headers[header.substring(0, 100)] = value.substring(0, 500)
            }
            return originalSetRequestHeader.apply(this, arguments)
          }

          xhr.send = function() {
            return originalSend.apply(this, arguments)
          }

          xhr.addEventListener('loadend', function() {
            request.response = {
              status: xhr.status,
              statusText: (xhr.statusText || '').substring(0, 100),
              duration: Date.now() - startTime
            }

            if (capture.requests.length >= capture.maxRequestsStored) {
              capture.requests = capture.requests.slice(-500)
            }
            capture.requests.push(request)
          })

          return xhr
        }
      }

      // Console capture setup
      if (!window.__seleniumConsoleCapture) {
        window.__seleniumConsoleCapture = {
          messages: [],
          originalConsole: {},
          maxMessagesStored: 1000 // Prevent memory leaks
        }

        const consoleLevels = ['log', 'info', 'warn', 'error', 'debug']
        const consoleCapture = window.__seleniumConsoleCapture

        consoleLevels.forEach(level => {
          consoleCapture.originalConsole[level] = console[level]
          console[level] = function() {
            const args = Array.prototype.slice.call(arguments)
            const message = args
              .map(arg => {
                try {
                  if (typeof arg === 'object' && arg !== null) {
                    return JSON.stringify(arg, null, 2).substring(0, 1000)
                  }
                  return String(arg).substring(0, 1000)
                } catch (e) {
                  return '[Object]'
                }
              })
              .join(' ')

            const logEntry = {
              level,
              message,
              timestamp: new Date().toISOString()
            }

            if (level === 'error') {
              try {
                logEntry.stack = (new Error().stack || '').substring(0, 2000)
              } catch (e) {
                // Ignore stack trace errors
              }
            }

            // Limit stored messages to prevent memory issues
            if (consoleCapture.messages.length >= consoleCapture.maxMessagesStored) {
              consoleCapture.messages = consoleCapture.messages.slice(-500)
            }
            consoleCapture.messages.push(logEntry)

            return consoleCapture.originalConsole[level].apply(this, arguments)
          }
        })
      }
    }
  }

  /**
   * Open a new browser instance
   * @param {Object} params - Tool parameters
   * @param {string} params.browser - Browser type
   * @param {boolean} params.headless - Headless mode
   * @param {number} params.width - Window width
   * @param {number} params.height - Window height
   * @returns {Promise<Object>} Result with browser session info
   */
  async openBrowser(params) {
    validateParams(params, {
      browser: { type: 'string', enum: ['chrome', 'firefox', 'edge'] },
      headless: { type: 'boolean' },
      width: { type: 'number', min: 400 },
      height: { type: 'number', min: 300 }
    })

    const browser = params.browser || 'chrome'
    const headless = params.headless || false
    const width = params.width || 1920
    const height = params.height || 1080

    // Update config
    this.browser.config.browser = browser
    this.browser.isHeadless = headless
    this.browser.config.windowSize = { width, height }

    await this.browser.initializeDriver(browser)

    // Enable logging after driver initialization
    await this._enableLogging()

    const sessionInfo = this.browser.getSessionInfo()

    return {
      success: true,
      message: `Successfully opened ${browser} browser with network and console logging enabled`,
      data: {
        browser,
        headless,
        windowSize: { width, height },
        sessionId: sessionInfo.sessionId,
        capabilities: sessionInfo.capabilities,
        loggingEnabled: this.loggingEnabled,
        timestamp: new Date().toISOString()
      }
    }
  }

  /**
   * Close the browser
   * @returns {Promise<Object>} Result with close status
   */
  async closeBrowser() {
    const sessionInfo = this.browser.getSessionInfo()
    await this.browser.quit()

    // Reset logging state
    this.loggingEnabled = false
    this.networkRequests = []
    this.consoleMessages = []

    return {
      success: true,
      message: 'Successfully closed browser',
      data: {
        sessionId: sessionInfo.sessionId,
        timestamp: new Date().toISOString()
      }
    }
  }

  /**
   * Set window size
   * @param {Object} params - Tool parameters
   * @param {number} params.width - Window width
   * @param {number} params.height - Window height
   * @returns {Promise<Object>} Result with new window size
   */
  async setWindowSize(params) {
    validateParams(params, {
      width: { required: true, type: 'number', min: 400 },
      height: { required: true, type: 'number', min: 300 }
    })

    await this.browser.setWindowSize(params.width, params.height)

    return {
      success: true,
      message: `Successfully set window size to ${params.width}x${params.height}`,
      data: {
        width: params.width,
        height: params.height,
        timestamp: new Date().toISOString()
      }
    }
  }

  /**
   * Switch to a different window
   * @param {Object} params - Tool parameters
   * @param {string} params.windowHandle - Window handle
   * @param {number} params.windowIndex - Window index
   * @returns {Promise<Object>} Result with window switch status
   */
  async switchWindow(params) {
    validateParams(params, {
      windowHandle: { type: 'string' },
      windowIndex: { type: 'number', min: 0 }
    })

    const handles = await this.browser.getWindowHandles()

    if (params.windowHandle) {
      await this.browser.switchToWindow(params.windowHandle)
      return {
        success: true,
        message: `Successfully switched to window handle: ${params.windowHandle}`,
        data: {
          windowHandle: params.windowHandle,
          totalWindows: handles.length,
          timestamp: new Date().toISOString()
        }
      }
    } else if (params.windowIndex !== undefined) {
      await this.browser.switchToWindow(params.windowIndex)
      return {
        success: true,
        message: `Successfully switched to window index: ${params.windowIndex}`,
        data: {
          windowIndex: params.windowIndex,
          windowHandle: handles[params.windowIndex],
          totalWindows: handles.length,
          timestamp: new Date().toISOString()
        }
      }
    } else {
      // If no parameters, return current window info
      return {
        success: true,
        message: 'Current window information',
        data: {
          totalWindows: handles.length,
          allHandles: handles,
          timestamp: new Date().toISOString()
        }
      }
    }
  }

  /**
   * Take a screenshot
   * @param {Object} params - Tool parameters
   * @param {string} params.filename - Optional filename
   * @returns {Promise<Object>} Result with screenshot data
   */
  async takeScreenshot(params) {
    validateParams(params, {
      filename: { type: 'string' }
    })

    const result = await this.browser.takeScreenshot(params.filename)

    if (params.filename) {
      return {
        success: true,
        message: `Screenshot saved to file: ${result}`,
        data: {
          filename: result,
          type: 'file',
          timestamp: new Date().toISOString()
        }
      }
    } else {
      return {
        success: true,
        message: 'Screenshot captured as base64 data',
        data: {
          screenshot: result,
          type: 'base64',
          timestamp: new Date().toISOString()
        }
      }
    }
  }

  /**
   * Execute JavaScript in the browser
   * @param {Object} params - Tool parameters
   * @param {string} params.script - JavaScript code
   * @param {Array} params.args - Script arguments
   * @returns {Promise<Object>} Result with script execution result
   */
  async executeScript(params) {
    validateParams(params, {
      script: { required: true, type: 'string' },
      args: { type: 'object' }
    })

    // Security validations for script execution
    this._validateScriptSecurity(params.script)

    const args = params.args || []

    // Sanitize and validate arguments
    const sanitizedArgs = this._sanitizeScriptArguments(args)

    // Limit script length to prevent DoS
    if (params.script.length > 10000) {
      throw new Error('Script too long: maximum 10000 characters allowed')
    }

    const result = await this.browser.executeScript(params.script, ...sanitizedArgs)

    return {
      success: true,
      message: 'Successfully executed JavaScript',
      data: {
        script: params.script.substring(0, 100) + (params.script.length > 100 ? '...' : ''),
        result,
        argsCount: sanitizedArgs.length,
        timestamp: new Date().toISOString()
      }
    }
  }

  /**
   * Validate script for security issues
   * @private
   */
  _validateScriptSecurity(script) {
    const dangerousPatterns = [
      /eval\s*\(/i,
      /Function\s*\(/i,
      /new\s+Function/i,
      /document\.write/i,
      /innerHTML\s*=/i,
      /outerHTML\s*=/i,
      /\.src\s*=/i,
      /location\s*=/i,
      /href\s*=/i,
      /import\s*\(/i,
      /require\s*\(/i,
      /__proto__/i,
      /prototype\s*\[/i,
      /constructor\s*\[/i
    ]

    for (const pattern of dangerousPatterns) {
      if (pattern.test(script)) {
        throw new Error(`Script contains potentially dangerous pattern: ${pattern.source}`)
      }
    }

    // Check for suspicious script content
    if (script.includes('alert(') || script.includes('confirm(') || script.includes('prompt(')) {
      console.warn('Script contains user interaction functions which may not work in automation context')
    }
  }

  /**
   * Sanitize script arguments
   * @private
   */
  _sanitizeScriptArguments(args) {
    if (!Array.isArray(args)) {
      throw new Error('Script arguments must be an array')
    }

    if (args.length > 20) {
      throw new Error('Too many script arguments: maximum 20 allowed')
    }

    return args.map((arg, index) => {
      // Limit argument complexity
      if (typeof arg === 'string' && arg.length > 5000) {
        throw new Error(`Argument ${index} too long: maximum 5000 characters allowed`)
      }

      if (typeof arg === 'object' && arg !== null) {
        try {
          const serialized = JSON.stringify(arg)
          if (serialized.length > 5000) {
            throw new Error(`Argument ${index} too complex: maximum 5000 characters when serialized`)
          }
        } catch (e) {
          throw new Error(`Argument ${index} is not serializable`)
        }
      }

      return arg
    })
  }

  /**
   * Scroll to an element
   * @param {Object} params - Tool parameters
   * @param {string} params.locator - Element locator
   * @returns {Promise<Object>} Result with scroll status
   */
  async scrollToElement(params) {
    validateParams(params, {
      locator: { required: true, type: 'string' }
    })

    await this.browser.scrollToElement(params.locator)

    return {
      success: true,
      message: `Successfully scrolled to element: ${params.locator}`,
      data: {
        locator: params.locator,
        action: 'scroll',
        timestamp: new Date().toISOString()
      }
    }
  }

  /**
   * Hover over an element
   * @param {Object} params - Tool parameters
   * @param {string} params.locator - Element locator
   * @returns {Promise<Object>} Result with hover status
   */
  async hoverOver(params) {
    validateParams(params, {
      locator: { required: true, type: 'string' }
    })

    await this.browser.hoverOverElement(params.locator)

    return {
      success: true,
      message: `Successfully hovered over element: ${params.locator}`,
      data: {
        locator: params.locator,
        action: 'hover',
        timestamp: new Date().toISOString()
      }
    }
  }

  /**
   * Drag and drop an element
   * @param {Object} params - Tool parameters
   * @param {string} params.sourceLocator - Source element locator
   * @param {string} params.targetLocator - Target element locator
   * @returns {Promise<Object>} Result with drag and drop status
   */
  async dragAndDrop(params) {
    validateParams(params, {
      sourceLocator: { required: true, type: 'string' },
      targetLocator: { required: true, type: 'string' }
    })

    await this.browser.dragAndDrop(params.sourceLocator, params.targetLocator)

    return {
      success: true,
      message: `Successfully dragged element from ${params.sourceLocator} to ${params.targetLocator}`,
      data: {
        sourceLocator: params.sourceLocator,
        targetLocator: params.targetLocator,
        action: 'dragAndDrop',
        timestamp: new Date().toISOString()
      }
    }
  }

  /**
   * Get network requests captured from the browser
   * @param {Object} params - Tool parameters
   * @param {string} params.filterType - Filter by request type
   * @param {boolean} params.includeResponseData - Include response data
   * @param {number} params.maxEntries - Maximum entries to return
   * @returns {Promise<Object>} Result with network requests
   */
  async getNetworkRequests(params) {
    validateParams(params, {
      filterType: { type: 'string', enum: ['all', 'xhr', 'fetch', 'document', 'stylesheet', 'script', 'image'] },
      includeResponseData: { type: 'boolean' },
      maxEntries: { type: 'number', min: 1, max: 1000 }
    })

    if (!this.loggingEnabled) {
      await this._enableLogging()
    }

    try {
      const requests = await this.browser.executeScript(`
        return window.__seleniumNetworkCapture ? 
          window.__seleniumNetworkCapture.requests : [];
      `)

      const filterType = params.filterType || 'all'
      const includeResponseData = params.includeResponseData || false
      const maxEntries = params.maxEntries || 100

      let filteredRequests = requests || []

      // Filter by type
      if (filterType !== 'all') {
        filteredRequests = filteredRequests.filter(req => req.type === filterType)
      }

      // Limit entries
      filteredRequests = filteredRequests.slice(-maxEntries)

      // Process requests
      const processedRequests = filteredRequests.map(request => {
        const processed = {
          id: request.id,
          method: request.method,
          url: request.url,
          type: request.type,
          timestamp: request.timestamp,
          duration: request.duration,
          status: request.response?.status,
          statusText: request.response?.statusText
        }

        if (includeResponseData && request.response) {
          processed.response = {
            status: request.response.status,
            statusText: request.response.statusText,
            headers: request.response.headers,
            duration: request.response.duration
          }
        }

        if (request.error) {
          processed.error = request.error
        }

        return processed
      })

      return {
        success: true,
        message: `Retrieved ${processedRequests.length} network requests`,
        data: {
          requests: processedRequests,
          totalCount: processedRequests.length,
          filterType,
          includeResponseData,
          timestamp: new Date().toISOString()
        }
      }
    } catch (error) {
      return {
        success: false,
        message: 'Failed to retrieve network requests',
        error: error.message,
        data: {
          requests: [],
          totalCount: 0,
          timestamp: new Date().toISOString()
        }
      }
    }
  }

  /**
   * Get console messages captured from the browser
   * @param {Object} params - Tool parameters
   * @param {string} params.level - Filter by message level
   * @param {number} params.maxEntries - Maximum entries to return
   * @param {boolean} params.includeStackTrace - Include stack trace for errors
   * @returns {Promise<Object>} Result with console messages
   */
  async getConsoleMessages(params) {
    validateParams(params, {
      level: { type: 'string', enum: ['all', 'log', 'info', 'warn', 'error', 'debug'] },
      maxEntries: { type: 'number', min: 1, max: 1000 },
      includeStackTrace: { type: 'boolean' }
    })

    if (!this.loggingEnabled) {
      await this._enableLogging()
    }

    try {
      const messages = await this.browser.executeScript(`
        return window.__seleniumConsoleCapture ? 
          window.__seleniumConsoleCapture.messages : [];
      `)

      const level = params.level || 'all'
      const maxEntries = params.maxEntries || 100
      const includeStackTrace = params.includeStackTrace || false

      let filteredMessages = messages || []

      // Filter by level
      if (level !== 'all') {
        filteredMessages = filteredMessages.filter(msg => msg.level === level)
      }

      // Limit entries
      filteredMessages = filteredMessages.slice(-maxEntries)

      // Process messages
      const processedMessages = filteredMessages.map(message => {
        const processed = {
          level: message.level,
          message: message.message,
          timestamp: message.timestamp
        }

        if (includeStackTrace && message.stack && message.level === 'error') {
          processed.stackTrace = message.stack
        }

        return processed
      })

      return {
        success: true,
        message: `Retrieved ${processedMessages.length} console messages`,
        data: {
          messages: processedMessages,
          totalCount: processedMessages.length,
          level,
          includeStackTrace,
          timestamp: new Date().toISOString()
        }
      }
    } catch (error) {
      return {
        success: false,
        message: 'Failed to retrieve console messages',
        error: error.message,
        data: {
          messages: [],
          totalCount: 0,
          timestamp: new Date().toISOString()
        }
      }
    }
  }
}
