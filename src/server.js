#!/usr/bin/env node

/**
 * Browser MCP Server
 * A comprehensive web automation server implementing the Model Context Protocol
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js'

import { BrowserWrapper } from './browser-wrapper.js'
import { NavigationTools, navigationTools } from './tools/navigation-tools.js'
import { ElementTools, elementTools } from './tools/element-tools.js'
import { BrowserTools, browserTools } from './tools/browser-tools.js'
import { mapSeleniumError } from './utils/errors.js'
import { logOperation } from './utils/helpers.js'

/**
 * Selenium MCP Server class
 * Provides web automation capabilities through the Model Context Protocol
 */
class BrowserMCPServer {
  constructor() {
    this.server = new Server(
      {
        name: 'browser-mcp-server',
        version: '1.0.0'
      },
      {
        capabilities: {
          tools: {}
        }
      }
    )

    this._initializeTools()
    this.setupRequestHandlers()
    this.setupErrorHandlers()
  }

  /**
   * Initialize tools and create method mappings
   * @private
   */
  _initializeTools() {
    // Initialize browser wrapper and tool classes
    this.browserWrapper = new BrowserWrapper()
    this.navigationTools = new NavigationTools(this.browserWrapper)
    this.elementTools = new ElementTools(this.browserWrapper)
    this.browserTools = new BrowserTools(this.browserWrapper)

    // Combined tool definitions
    this.allTools = {
      ...navigationTools,
      ...elementTools,
      ...browserTools
    }

    // Create optimized tool method mappings
    this.toolMethods = this._createToolMethodMappings()
  }

  /**
   * Create tool method mappings with proper binding
   * @private
   */
  _createToolMethodMappings() {
    const mappings = {}

    // Navigation tools
    const navMethods = ['navigateTo', 'goBack', 'goForward', 'refreshPage', 'getCurrentUrl', 'getPageTitle']
    navMethods.forEach(method => {
      const toolName = this._camelToSnakeCase(method)
      mappings[toolName] = this.navigationTools[method].bind(this.navigationTools)
    })

    // Element tools
    const elementMethods = [
      'findElement',
      'findElements',
      'waitForElement',
      'elementExists',
      'clickElement',
      'typeText',
      'clearField',
      'submitForm',
      'getText',
      'getAttribute'
    ]
    elementMethods.forEach(method => {
      const toolName = this._camelToSnakeCase(method)
      mappings[toolName] = this.elementTools[method].bind(this.elementTools)
    })

    // Browser tools
    const browserMethods = [
      'openBrowser',
      'closeBrowser',
      'setWindowSize',
      'switchWindow',
      'takeScreenshot',
      'executeScript',
      'scrollToElement',
      'hoverOver',
      'dragAndDrop',
      'getNetworkRequests',
      'getConsoleMessages'
    ]
    browserMethods.forEach(method => {
      const toolName = this._camelToSnakeCase(method)
      mappings[toolName] = this.browserTools[method].bind(this.browserTools)
    })

    return mappings
  }

  /**
   * Convert camelCase to snake_case
   * @private
   */
  _camelToSnakeCase(str) {
    return str.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`)
  }

  /**
   * Set up MCP request handlers
   */
  setupRequestHandlers() {
    // Handle list_tools requests
    this.server.setRequestHandler(ListToolsRequestSchema, async() => {
      try {
        logOperation('list_tools', {}, 'requested')

        const tools = Object.values(this.allTools).map(tool => ({
          name: tool.name,
          description: tool.description,
          inputSchema: tool.inputSchema
        }))

        logOperation('list_tools', { count: tools.length }, 'success')

        return { tools }
      } catch (error) {
        logOperation('list_tools', { error: error.message }, 'error')
        throw error
      }
    })

    // Handle call_tool requests
    this.server.setRequestHandler(CallToolRequestSchema, async request => {
      const { name, arguments: args } = request.params

      logOperation('call_tool', { name, hasArgs: !!args }, 'requested')

      try {
        // Validate tool exists
        if (!this.toolMethods[name]) {
          throw new Error(`Unknown tool: ${name}`)
        }

        // Validate arguments
        this._validateToolArguments(name, args)

        // Execute the tool
        const result = await this.toolMethods[name](args || {})

        logOperation('call_tool', { name }, 'success')

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(result, null, 2)
            }
          ]
        }
      } catch (error) {
        return this._handleToolError(error, name, args)
      }
    })
  }

  /**
   * Validate tool arguments against schema
   * @private
   */
  _validateToolArguments(toolName, args) {
    const tool = this.allTools[toolName]
    if (!tool || !tool.inputSchema) return

    // Basic validation - could be extended with JSON schema validation
    const required = tool.inputSchema.required || []
    const properties = tool.inputSchema.properties || {}

    for (const field of required) {
      if (!args || !(field in args) || args[field] === undefined || args[field] === null) {
        throw new Error(`Missing required parameter: ${field}`)
      }
    }

    // Type validation for key parameters
    for (const [key, value] of Object.entries(args || {})) {
      const propSchema = properties[key]
      if (propSchema && propSchema.type) {
        const actualType = typeof value
        if (propSchema.type !== actualType && value !== null) {
          throw new Error(`Parameter '${key}' expected type ${propSchema.type}, got ${actualType}`)
        }
      }
    }
  }

  /**
   * Handle tool execution errors
   * @private
   */
  async _handleToolError(error, toolName, args) {
    logOperation('call_tool', { name: toolName, error: error.message }, 'error')

    // Map Selenium errors to our custom error types
    const mappedError = mapSeleniumError(error, { tool: toolName, args })

    // Take screenshot on failure if configured and driver is available
    await this._takeErrorScreenshot(toolName, mappedError)

    // Sanitize error details to prevent information leakage
    const sanitizedError = this._sanitizeErrorDetails(mappedError)
    const sanitizedArgs = this._sanitizeErrorArguments(args)

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(
            {
              success: false,
              error: {
                name: sanitizedError.name,
                message: sanitizedError.message,
                code: sanitizedError.code,
                details: sanitizedError.details,
                timestamp: sanitizedError.timestamp
              },
              tool: toolName,
              arguments: sanitizedArgs
            },
            null,
            2
          )
        }
      ],
      isError: true
    }
  }

  /**
   * Sanitize error details to prevent information leakage
   * @private
   */
  _sanitizeErrorDetails(error) {
    const sanitized = { ...error }

    // Remove potentially sensitive information from error messages
    if (sanitized.message) {
      sanitized.message = sanitized.message
        .replace(/file:\/\/[^\s]*/g, '[FILEPATH]')
        .replace(/C:\\[^\s]*/g, '[FILEPATH]')
        .replace(/\/[^\s]*\/[^\s]*/g, '[FILEPATH]')
        .replace(/localhost:\d+/g, '[LOCALHOST]')
        .replace(/127\.0\.0\.1:\d+/g, '[LOCALHOST]')
        .replace(/\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}:\d+/g, '[IPADDRESS]')
    }

    // Sanitize details object
    if (sanitized.details && typeof sanitized.details === 'object') {
      const sanitizedDetails = {}
      for (const [key, value] of Object.entries(sanitized.details)) {
        if (typeof value === 'string') {
          sanitizedDetails[key] = value
            .replace(/file:\/\/[^\s]*/g, '[FILEPATH]')
            .replace(/C:\\[^\s]*/g, '[FILEPATH]')
            .replace(/\/[^\s]*\/[^\s]*/g, '[FILEPATH]')
        } else if (key !== 'originalError' && key !== 'stack') {
          // Include non-sensitive details
          sanitizedDetails[key] = value
        }
      }
      sanitized.details = sanitizedDetails
    }

    return sanitized
  }

  /**
   * Sanitize error arguments to prevent information leakage
   * @private
   */
  _sanitizeErrorArguments(args) {
    if (!args || typeof args !== 'object') {
      return args
    }

    const sanitized = {}
    for (const [key, value] of Object.entries(args)) {
      if (typeof value === 'string') {
        // Truncate long strings and remove sensitive patterns
        let sanitizedValue = value.length > 200 ? value.substring(0, 200) + '...' : value
        sanitizedValue = sanitizedValue
          .replace(/password['"]*:\s*['"]*[^'",\s]+/gi, 'password: "[REDACTED]"')
          .replace(/token['"]*:\s*['"]*[^'",\s]+/gi, 'token: "[REDACTED]"')
          .replace(/key['"]*:\s*['"]*[^'",\s]+/gi, 'key: "[REDACTED]"')
        sanitized[key] = sanitizedValue
      } else {
        sanitized[key] = value
      }
    }
    return sanitized
  }

  /**
   * Take error screenshot if configured
   * @private
   */
  async _takeErrorScreenshot(toolName, _error) {
    if (this.browserWrapper.config.screenshotOnFailure && this.browserWrapper.driver) {
      try {
        const screenshot = await this.browserWrapper.takeScreenshot(`error_${toolName}_${Date.now()}`)
        console.warn(`Error screenshot saved: ${screenshot}`)
      } catch (screenshotError) {
        console.warn('Failed to take error screenshot:', screenshotError.message)
      }
    }
  }

  /**
   * Set up error handlers for the server
   */
  setupErrorHandlers() {
    // Handle uncaught errors
    this.server.onerror = error => {
      console.error('MCP Server error:', error)
    }

    // Handle process errors
    process.on('unhandledRejection', (reason, promise) => {
      console.error('Unhandled Rejection at:', promise, 'reason:', reason)
      this.cleanup()
    })

    process.on('uncaughtException', error => {
      console.error('Uncaught Exception:', error)
      this.cleanup()
      process.exit(1)
    })

    // Handle process termination
    const gracefulShutdown = signal => {
      console.log(`Received ${signal}, shutting down gracefully...`)
      this.cleanup()
      process.exit(0)
    }

    process.on('SIGINT', () => gracefulShutdown('SIGINT'))
    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'))
  }

  /**
   * Clean up resources
   */
  async cleanup() {
    try {
      if (this.browserWrapper?.driver) {
        console.log('Closing WebDriver session...')
        await this.browserWrapper.quit()
      }
    } catch (error) {
      console.warn('Error during cleanup:', error.message)
    }
  }

  /**
   * Start the MCP server
   */
  async start() {
    try {
      const transport = new StdioServerTransport()

      console.error('Browser MCP Server starting...')
      console.error('Available tools:', Object.keys(this.allTools).length)

      await this.server.connect(transport)

      console.error('Browser MCP Server started successfully')
      console.error('Connection established via stdio transport')

      logOperation(
        'server_start',
        {
          toolCount: Object.keys(this.allTools).length,
          serverName: 'browser-mcp-server',
          version: '1.0.0'
        },
        'success'
      )

      // Keep the server running
      return new Promise(() => {}) // Never resolves, keeps process alive
    } catch (error) {
      console.error('Failed to start server:', error)
      throw error
    }
  }

  /**
   * Get server status and information
   */
  getServerInfo() {
    return {
      name: 'browser-mcp-server',
      version: '1.0.0',
      tools: Object.keys(this.allTools).length,
      browserSession: this.browserWrapper.getSessionInfo(),
      capabilities: ['web-automation', 'browser-management', 'element-interaction']
    }
  }
}

/**
 * Main entry point
 */
async function main() {
  // Display startup banner to stderr so it doesn't interfere with MCP protocol
  console.error(`
╔═══════════════════════════════════════╗
║         Browser MCP Server v1.0.0     ║
║    Web Automation via MCP Protocol    ║
╚═══════════════════════════════════════╝
`)

  try {
    const server = new BrowserMCPServer()
    await server.start()
  } catch (error) {
    console.error('Failed to start Browser MCP Server:', error)
    process.exit(1)
  }
}

// Always start the server when this module is run
if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('server.js')) {
  main().catch(error => {
    console.error('Fatal error:', error)
    process.exit(1)
  })
}

export { BrowserMCPServer, main }
