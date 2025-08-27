#!/usr/bin/env node

/**
 * Test client for Browser MCP Server
 * Demonstrates usage of all major tools and capabilities
 */

import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js'
import { spawn } from 'child_process'
import path from 'path'

/**
 * Test client class for Selenium MCP Server
 */
class BrowserMCPTestClient {
  constructor() {
    this.client = null
    this.serverProcess = null
  }

  /**
   * Start the MCP server and connect to it
   */
  async connect() {
    console.log('🚀 Starting Browser MCP Server...')

    // Spawn the server process
    const serverPath = path.resolve(process.cwd(), 'src/server.js')
    this.serverProcess = spawn(process.execPath, [serverPath], {
      stdio: ['pipe', 'pipe', 'inherit'],
      cwd: process.cwd(),
      shell: false
    })

    // Create client and connect via stdio
    this.client = new Client(
      {
        name: 'browser-test-client',
        version: '1.0.0'
      },
      {
        capabilities: {}
      }
    )

    const transport = new StdioClientTransport({
      readable: this.serverProcess.stdout,
      writable: this.serverProcess.stdin
    })

    await this.client.connect(transport)
    console.log('✅ Connected to Browser MCP Server')
  }

  /**
   * Disconnect from the server
   */
  async disconnect() {
    if (this.client) {
      await this.client.close()
    }
    if (this.serverProcess) {
      this.serverProcess.kill()
    }
    console.log('🔌 Disconnected from server')
  }

  /**
   * List all available tools
   */
  async listTools() {
    console.log('\n📋 Available Tools:')
    const response = await this.client.listTools()

    response.tools.forEach((tool, index) => {
      console.log(`${index + 1}. ${tool.name} - ${tool.description}`)
    })

    return response.tools
  }

  /**
   * Call a tool with parameters
   */
  async callTool(name, args = {}) {
    console.log(`\n🔧 Calling tool: ${name}`)
    if (Object.keys(args).length > 0) {
      console.log('   Parameters:', JSON.stringify(args, null, 2))
    }

    try {
      const response = await this.client.callTool({ name, arguments: args })
      const result = JSON.parse(response.content[0].text)

      if (result.success) {
        console.log(`✅ ${result.message}`)
        if (result.data) {
          console.log('   Data:', JSON.stringify(result.data, null, 2))
        }
      } else {
        console.log(`❌ Error: ${result.error.message}`)
      }

      return result
    } catch (error) {
      console.log(`❌ Tool execution failed: ${error.message}`)
      throw error
    }
  }

  /**
   * Wait for a specified amount of time
   */
  async wait(ms) {
    console.log(`⏳ Waiting ${ms}ms...`)
    return new Promise(resolve => setTimeout(resolve, ms))
  }

  /**
   * Run comprehensive test suite
   */
  async runTests() {
    try {
      // List all tools
      await this.listTools()

      // Test 1: Open browser
      console.log('\n🧪 Test 1: Opening browser...')
      await this.callTool('open_browser', {
        browser: 'chrome',
        headless: true,
        width: 1920,
        height: 1080
      })

      // Test 2: Navigate to a website
      console.log('\n🧪 Test 2: Navigating to example.com...')
      await this.callTool('navigate_to', {
        url: 'https://example.com'
      })

      // Test 3: Get page title
      console.log('\n🧪 Test 3: Getting page title...')
      await this.callTool('get_page_title')

      // Test 4: Get current URL
      console.log('\n🧪 Test 4: Getting current URL...')
      await this.callTool('get_current_url')

      // Test 5: Find an element
      console.log('\n🧪 Test 5: Finding page heading...')
      await this.callTool('find_element', {
        locator: 'css:h1'
      })

      // Test 6: Get text from element
      console.log('\n🧪 Test 6: Getting text from heading...')
      await this.callTool('get_text', {
        locator: 'css:h1'
      })

      // Test 7: Take screenshot
      console.log('\n🧪 Test 7: Taking screenshot...')
      await this.callTool('take_screenshot', {
        filename: 'test_example_page'
      })

      // Test 8: Execute JavaScript
      console.log('\n🧪 Test 8: Executing JavaScript...')
      await this.callTool('execute_script', {
        script: 'return document.title;'
      })

      // Test 9: Navigate to a form page for interaction tests
      console.log('\n🧪 Test 9: Navigating to httpbin.org for form testing...')
      await this.callTool('navigate_to', {
        url: 'https://httpbin.org/forms/post'
      })

      await this.wait(2000)

      // Test 10: Check if form exists
      console.log('\n🧪 Test 10: Checking if form exists...')
      await this.callTool('element_exists', {
        locator: 'css:form'
      })

      // Test 11: Find input fields
      console.log('\n🧪 Test 11: Finding input fields...')
      await this.callTool('find_elements', {
        locator: 'css:input[type="text"]'
      })

      // Test 12: Type into the first input field
      console.log('\n🧪 Test 12: Typing into custname field...')
      await this.callTool('type_text', {
        locator: 'css:input[name="custname"]',
        text: 'Test User'
      })

      // Test 13: Type into email field
      console.log('\n🧪 Test 13: Typing into custtel field...')
      await this.callTool('type_text', {
        locator: 'css:input[name="custtel"]',
        text: '123-456-7890'
      })

      // Test 14: Get attribute value
      console.log('\n🧪 Test 14: Getting value attribute...')
      await this.callTool('get_attribute', {
        locator: 'css:input[name="custname"]',
        attribute: 'value'
      })

      // Test 15: Take final screenshot
      console.log('\n🧪 Test 15: Taking final screenshot...')
      await this.callTool('take_screenshot', {
        filename: 'test_form_filled'
      })

      // Test 16: Close browser
      console.log('\n🧪 Test 16: Closing browser...')
      await this.callTool('close_browser')

      console.log('\n🎉 All tests completed successfully!')
    } catch (error) {
      console.error('\n💥 Test failed:', error.message)

      // Try to close browser on error
      try {
        await this.callTool('close_browser')
      } catch (cleanupError) {
        console.warn('Could not close browser during cleanup:', cleanupError.message)
      }

      throw error
    }
  }

  /**
   * Run specific tool demonstration
   */
  async demonstrateTool(toolName) {
    const demos = {
      browser_management: async() => {
        console.log('\n🎯 Browser Management Demo')
        await this.callTool('open_browser', { browser: 'chrome', headless: true })
        await this.callTool('set_window_size', { width: 1280, height: 720 })
        await this.callTool('navigate_to', { url: 'https://example.com' })
        await this.callTool('take_screenshot', { filename: 'browser_demo' })
        await this.callTool('close_browser')
      },

      navigation: async() => {
        console.log('\n🎯 Navigation Demo')
        await this.callTool('open_browser', { browser: 'chrome', headless: true })
        await this.callTool('navigate_to', { url: 'https://example.com' })
        await this.callTool('get_current_url')
        await this.callTool('get_page_title')
        await this.callTool('navigate_to', { url: 'https://httpbin.org' })
        await this.callTool('go_back')
        await this.callTool('go_forward')
        await this.callTool('refresh_page')
        await this.callTool('close_browser')
      },

      element_interaction: async() => {
        console.log('\n🎯 Element Interaction Demo')
        await this.callTool('open_browser', { browser: 'chrome', headless: true })
        await this.callTool('navigate_to', { url: 'https://httpbin.org/forms/post' })
        await this.wait(2000)
        await this.callTool('element_exists', { locator: 'css:form' })
        await this.callTool('find_element', { locator: 'css:input[name="custname"]' })
        await this.callTool('type_text', { locator: 'css:input[name="custname"]', text: 'Demo User' })
        await this.callTool('get_attribute', { locator: 'css:input[name="custname"]', attribute: 'value' })
        await this.callTool('clear_field', { locator: 'css:input[name="custname"]' })
        await this.callTool('close_browser')
      },

      network_console_logging: async() => {
        await this.demoNetworkAndConsoleLogging()
      }
    }

    if (demos[toolName]) {
      await demos[toolName]()
    } else {
      console.log(`❌ Unknown demo: ${toolName}`)
      console.log(`Available demos: ${Object.keys(demos).join(', ')}`)
    }
  }

  /**
   * Demonstrates network and console logging capabilities
   */
  async demoNetworkAndConsoleLogging() {
    console.log('\n=== Network and Console Logging Demo ===')

    try {
      // Open browser
      console.log('1. Opening browser...')
      await this.callTool('open_browser', { browser: 'chrome', headless: true })

      // Navigate to a page that makes network requests and logs to console
      console.log('2. Navigating to example page...')
      await this.callTool('navigate_to', { url: 'https://httpbin.org/html' })

      // Execute some JavaScript that makes network requests and console logs
      console.log('3. Executing JavaScript that generates network requests and console logs...')
      await this.callTool('execute_script', {
        script: `
          console.log('Starting network and console demo');
          console.info('This is an info message');
          console.warn('This is a warning message');
          console.error('This is an error message');
          
          // Make some network requests
          fetch('/json')
            .then(response => response.json())
            .then(data => console.log('Fetch request completed:', data))
            .catch(error => console.error('Fetch error:', error));
          
          // Make an XHR request
          const xhr = new XMLHttpRequest();
          xhr.open('GET', '/xml');
          xhr.onload = function() {
            console.log('XHR request completed');
          };
          xhr.send();
          
          console.log('Demo JavaScript executed');
        `
      })

      // Wait a moment for requests to complete
      console.log('4. Waiting for requests to complete...')
      await new Promise(resolve => setTimeout(resolve, 2000))

      // Get network requests
      console.log('5. Retrieving network requests...')
      const networkResult = await this.callTool('get_network_requests', {
        filterType: 'all',
        includeResponseData: true,
        maxEntries: 10
      })
      console.log('Network requests:', JSON.stringify(networkResult.data.requests, null, 2))

      // Get console messages
      console.log('6. Retrieving console messages...')
      const consoleResult = await this.callTool('get_console_messages', {
        level: 'all',
        maxEntries: 10,
        includeStackTrace: true
      })
      console.log('Console messages:', JSON.stringify(consoleResult.data.messages, null, 2))

      // Filter only error messages
      console.log('7. Retrieving only error messages...')
      const errorResult = await this.callTool('get_console_messages', {
        level: 'error',
        maxEntries: 5,
        includeStackTrace: true
      })
      console.log('Error messages:', JSON.stringify(errorResult.data.messages, null, 2))

      // Filter only fetch requests
      console.log('8. Retrieving only fetch requests...')
      const fetchResult = await this.callTool('get_network_requests', {
        filterType: 'fetch',
        includeResponseData: false,
        maxEntries: 5
      })
      console.log('Fetch requests:', JSON.stringify(fetchResult.data.requests, null, 2))

      console.log('Network and console logging demo completed successfully!')
    } catch (error) {
      console.error('Demo failed:', error)
    } finally {
      try {
        await this.callTool('close_browser')
      } catch (cleanupError) {
        console.warn('Failed to close browser:', cleanupError.message)
      }
    }
  }
}

/**
 * Main execution function
 */
async function main() {
  const args = process.argv.slice(2)
  const testClient = new BrowserMCPTestClient()

  // Setup cleanup handlers
  process.on('SIGINT', async() => {
    console.log('\n🛑 Received interrupt signal, cleaning up...')
    await testClient.disconnect()
    process.exit(0)
  })

  try {
    await testClient.connect()

    if (args.length === 0) {
      // Run full test suite
      await testClient.runTests()
    } else if (args[0] === 'list') {
      // Just list tools
      await testClient.listTools()
    } else if (args[0] === 'demo' && args[1]) {
      // Run specific demo
      await testClient.demonstrateTool(args[1])
    } else {
      // Call specific tool
      const toolName = args[0]
      const toolArgs = args[1] ? JSON.parse(args[1]) : {}
      await testClient.callTool(toolName, toolArgs)
    }
  } catch (error) {
    console.error('❌ Test execution failed:', error.message)
    process.exit(1)
  } finally {
    await testClient.disconnect()
  }
}

// Usage examples
const isMainModule =
  import.meta.url === `file://${process.argv[1]}` ||
  process.argv[1]?.endsWith('test-client.js') ||
  process.argv.length === 2

if (isMainModule) {
  console.log(`
╔════════════════════════════════════════╗
║        Browser MCP Test Client         ║
╠════════════════════════════════════════╣
║ Usage:                                 ║
║   node examples/test-client.js         ║
║   node examples/test-client.js list    ║
║   node examples/test-client.js demo navigation ║
║   node examples/test-client.js demo network_console_logging ║
║   node examples/test-client.js open_browser '{"browser":"chrome"}' ║
╚════════════════════════════════════════╝
`)

  main().catch(error => {
    console.error('Fatal error:', error)
    process.exit(1)
  })
}
