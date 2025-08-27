# Browser MCP Server

A comprehensive web automation server implementing the Model Context Protocol (MCP) for seamless integration with AI assistants. This server provides powerful browser automation capabilities. Under the hood, it currently uses Selenium WebDriver.

## 🚀 Features

### Core Capabilities
- **Multi-Browser Support**: Chrome, Firefox, and Edge browsers
- **Headless & GUI Modes**: Flexible execution environments  
- **Element Interaction**: Click, type, hover, drag & drop operations
- **Navigation Control**: URL navigation, history management, page refresh
- **Data Extraction**: Get text, attributes, page titles, and screenshots
- **Advanced Actions**: JavaScript execution, scrolling, window management
- **Network Monitoring**: Capture and analyze HTTP requests (XHR, Fetch)
- **Console Logging**: Monitor browser console messages and errors
- **Robust Error Handling**: Custom error types with detailed context
- **Retry Mechanisms**: Automatic retry for flaky operations
- **Session Management**: Proper WebDriver lifecycle management

### MCP Integration
- **27+ Tools**: Comprehensive web automation toolkit
- **JSON Schema Validation**: Proper input validation for all tools
- **Error Recovery**: Screenshot capture on failures
- **Logging**: Detailed operation logging for debugging
- **Graceful Shutdown**: Clean resource cleanup

## 📦 Installation

### Prerequisites
- Node.js 18.0.0 or higher
- Chrome, Firefox, or Edge browser installed

### Global Installation (Recommended)

Install globally via npm for universal access:

```bash
# Install the Browser MCP server globally
npm install -g browser-mcp-1.0.2.tgz

```

### Local Development Installation

For development or customization:

1. **Clone the repository**
   ```bash
   git clone https://github.com/your-username/browser-mcp-server.git
   cd browser-mcp-server
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Install browser drivers** (ChromeDriver will be installed automatically)
   ```bash
   # For Firefox (optional)
   npm install geckodriver
   
   # For Edge (optional)  
   npm install edgedriver
   ```

4. **Verify installation**
   ```bash
   npm test
   ```

## 🔧 Usage

### Starting the Server

The MCP server communicates via stdio and is designed to be used with MCP clients:

```bash
npm start
```

### Testing with the Included Client

Run the comprehensive test suite:

```bash
# Full test suite
npm test

# List available tools
node examples/test-client.js list

# Run specific demos
node examples/test-client.js demo navigation
node examples/test-client.js demo browser_management
node examples/test-client.js demo element_interaction

# Call individual tools
node examples/test-client.js open_browser '{"browser":"chrome","headless":true}'

# Test all Browser MCP tools (comprehensive)
npm run test:comprehensive

# Test essential tools (quick test)
npm run test:tools

# Run all tests (same as comprehensive)
npm run test:all
```

### Integration with Cursor IDE / Claude Desktop

#### **Global Configuration (Recommended)**

Add this to your global Cursor MCP settings (`~/.cursor/mcp.json`):

```json
{
  "mcpServers": {
    "Browser": {
      "command": "browser-mcp",
      "env": {}
    }
  }
}
```


## 🛠️ Available Tools

### Browser Management

| Tool | Description | Parameters |
|------|-------------|------------|
| `open_browser` | Open a new browser instance | `browser`, `headless`, `width`, `height` |
| `close_browser` | Close the current browser | None |
| `set_window_size` | Set browser window size | `width`, `height` |
| `switch_window` | Switch between browser windows/tabs | `windowHandle` or `windowIndex` |
| `take_screenshot` | Capture page screenshot | `filename` (optional) |

### Navigation

| Tool | Description | Parameters |
|------|-------------|------------|
| `navigate_to` | Navigate to a URL | `url` |
| `go_back` | Navigate back in history | None |
| `go_forward` | Navigate forward in history | None |
| `refresh_page` | Refresh current page | None |
| `get_current_url` | Get current page URL | None |
| `get_page_title` | Get page title | None |

### Element Discovery

| Tool | Description | Parameters |
|------|-------------|------------|
| `find_element` | Find a single element | `locator` |
| `find_elements` | Find multiple elements | `locator` |
| `wait_for_element` | Wait for element to be visible | `locator`, `timeout` |
| `element_exists` | Check if element exists | `locator` |

### Element Interaction

| Tool | Description | Parameters |
|------|-------------|------------|
| `click_element` | Click on an element | `locator` |
| `type_text` | Type text into an element | `locator`, `text`, `clear` |
| `clear_field` | Clear input field content | `locator` |
| `submit_form` | Submit a form | `locator` |
| `get_text` | Get element text content | `locator` |
| `get_attribute` | Get element attribute value | `locator`, `attribute` |

### Advanced Actions

| Tool | Description | Parameters |
|------|-------------|------------|
| `execute_script` | Execute JavaScript code | `script`, `args` |
| `scroll_to_element` | Scroll to bring element into view | `locator` |
| `hover_over` | Hover mouse over element | `locator` |
| `drag_and_drop` | Drag element to target | `sourceLocator`, `targetLocator` |

### Network & Console Monitoring

| Tool | Description | Parameters |
|------|-------------|------------|
| `get_network_requests` | Capture browser network requests | `filterType`, `includeResponseData`, `maxEntries` |
| `get_console_messages` | Capture browser console messages | `level`, `maxEntries`, `includeStackTrace` |

## 🎯 Locator Strategies

The server supports multiple locator strategies:

```javascript
// CSS Selectors (default)
"css:.button"
".submit-btn"
"#username"

// XPath
"xpath://button[@class='submit']"
"xpath://div[contains(text(), 'Login')]"

// ID
"id:submit-button"

// Name
"name:username"

// Class Name
"class:form-control"

// Tag Name
"tag:button"

// Link Text
"linktext:Click Here"

// Partial Link Text
"partiallinktext:Click"
```

## 📝 Examples

### Basic Web Scraping

```javascript
// Open browser and navigate
await callTool('open_browser', { browser: 'chrome', headless: true })
await callTool('navigate_to', { url: 'https://example.com' })

// Extract data
const title = await callTool('get_page_title')
const headingText = await callTool('get_text', { locator: 'css:h1' })
const links = await callTool('find_elements', { locator: 'css:a' })

// Take screenshot
await callTool('take_screenshot', { filename: 'example_page' })

// Cleanup
await callTool('close_browser')
```

### Form Automation

```javascript
// Navigate to form
await callTool('open_browser', { browser: 'chrome' })
await callTool('navigate_to', { url: 'https://example.com/form' })

// Fill form fields
await callTool('type_text', { 
  locator: 'css:#username', 
  text: 'testuser' 
})
await callTool('type_text', { 
  locator: 'css:#password', 
  text: 'password123' 
})

// Submit form
await callTool('click_element', { locator: 'css:button[type="submit"]' })

// Wait for result
await callTool('wait_for_element', { 
  locator: 'css:.success-message',
  timeout: 10000 
})
```

### JavaScript Execution

```javascript
// Execute complex JavaScript
await callTool('execute_script', {
  script: `
    const elements = document.querySelectorAll('.product');
    return Array.from(elements).map(el => ({
      title: el.querySelector('.title').textContent,
      price: el.querySelector('.price').textContent
    }));
  `
})

// Scroll and interact
await callTool('execute_script', {
  script: 'window.scrollTo(0, document.body.scrollHeight);'
})
```

### Network & Console Monitoring

```javascript
// Capture all network requests
await callTool('get_network_requests', {
  filterType: 'all',
  includeResponseData: true,
  maxEntries: 50
})

// Filter only fetch requests
await callTool('get_network_requests', {
  filterType: 'fetch',
  includeResponseData: false,
  maxEntries: 10
})

// Get all console messages
await callTool('get_console_messages', {
  level: 'all',
  maxEntries: 100,
  includeStackTrace: false
})

// Get only error messages with stack traces
await callTool('get_console_messages', {
  level: 'error',
  maxEntries: 20,
  includeStackTrace: true
})
```

## ⚙️ Configuration

### Browser Configuration

Edit `src/config/browser-config.js` to customize browser settings:

```javascript
export const DEFAULT_CONFIG = {
  browser: 'chrome',
  headless: false,
  windowSize: { width: 1920, height: 1080 },
  timeouts: {
    implicit: 10000,
    explicit: 30000,
    pageLoad: 60000
  },
  retryAttempts: 3,
  retryDelay: 1000,
  screenshotOnFailure: true
}
```

### Environment Variables

```bash
# Logging level
SELENIUM_LOG_LEVEL=INFO

# Default browser
SELENIUM_DEFAULT_BROWSER=chrome

# Screenshot directory
SELENIUM_SCREENSHOT_DIR=./screenshots
```

## 🧪 Development

### Project Structure

```
browser-mcp-server/
├── src/
│   ├── config/
│   │   └── browser-config.js     # Browser configurations
│   ├── tools/
│   │   ├── navigation-tools.js   # Navigation operations
│   │   ├── element-tools.js      # Element interactions
│   │   └── browser-tools.js      # Browser management
│   ├── utils/
│   │   ├── errors.js             # Custom error classes
│   │   └── helpers.js            # Utility functions
│   ├── browser-wrapper.js        # Browser automation wrapper
│   └── server.js                 # Main MCP server
├── examples/
│   └── test-client.js            # Test client
├── screenshots/                  # Screenshot output
└── docs/                        # Generated documentation
```

### Code Quality

```bash
# Linting
npm run lint
npm run lint:fix

# Formatting
npm run format
npm run format:check

# Documentation
npm run docs
```

### Adding New Tools

1. Create tool definition in appropriate tools file:

```javascript
export const newTools = {
  my_new_tool: {
    name: 'my_new_tool',
    description: 'Description of the new tool',
    inputSchema: {
      type: 'object',
      properties: {
        param1: { type: 'string', description: 'Parameter 1' }
      },
      required: ['param1']
    }
  }
}
```

2. Implement tool method in tool class:

```javascript
async myNewTool(params) {
  validateParams(params, {
    param1: { required: true, type: 'string' }
  })
  
  // Tool implementation
  const result = await this.selenium.someOperation(params.param1)
  
  return {
    success: true,
    message: 'Tool executed successfully',
    data: { result }
  }
}
```

3. Register tool in server.js:

```javascript
this.toolMethods = {
  // ... existing tools
  my_new_tool: this.newTools.myNewTool.bind(this.newTools)
}
```

## 🔒 Security Considerations

- **Headless Mode**: Use headless browsers in production
- **URL Validation**: Validate and sanitize input URLs
- **Resource Limits**: Set appropriate timeouts and limits
- **Error Handling**: Avoid exposing sensitive information in errors
- **Screenshots**: Be mindful of sensitive data in screenshots

## 🐛 Troubleshooting

### Common Issues

**WebDriver not found**
```bash
# Install ChromeDriver
npm install chromedriver

# Or download manually from https://chromedriver.chromium.org/
```

**Browser crashes or hangs**
```bash
# Try different browser options
await callTool('open_browser', { 
  browser: 'chrome', 
  headless: true,
  // Add more stability options
})
```

**Element not found**
```bash
# Use wait_for_element before interaction
await callTool('wait_for_element', { 
  locator: 'css:.slow-loading-element',
  timeout: 30000 
})
```

### Debug Mode

Enable detailed logging:

```bash
DEBUG=selenium:* npm start
```

## 📖 API Reference

### Response Format

All tools return standardized responses:

```javascript
{
  "success": true,
  "message": "Operation completed successfully",
  "data": {
    // Tool-specific result data
  }
}
```

Error responses:

```javascript
{
  "success": false,
  "error": {
    "name": "ElementError",
    "message": "Element not found",
    "code": "ELEMENT_ERROR",
    "details": { /* Additional context */ },
    "timestamp": "2024-01-01T00:00:00.000Z"
  }
}
```

### Error Types

- **BrowserError**: Browser startup/management issues
- **ElementError**: Element interaction failures  
- **NavigationError**: Navigation/URL problems
- **TimeoutError**: Operation timeouts
- **ValidationError**: Invalid parameters
- **WebDriverError**: WebDriver initialization issues
- **ScreenshotError**: Screenshot capture failures

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/new-tool`
3. Make changes and add tests
4. Ensure code quality: `npm run lint && npm run format`
5. Commit changes: `git commit -m 'Add new tool'`
6. Push to branch: `git push origin feature/new-tool`
7. Submit a pull request

## 📄 License

MIT License - see [LICENSE](LICENSE) file for details.

## 🙋‍♂️ Support

- **Issues**: [GitHub Issues](https://github.com/your-username/browser-mcp-server/issues)
- **Discussions**: [GitHub Discussions](https://github.com/your-username/browser-mcp-server/discussions)
- **Documentation**: [API Docs](./docs/)

## 🗺️ Roadmap

- [ ] **Page Object Model**: Built-in POM patterns
- [ ] **Visual Testing**: Image comparison capabilities  
- [ ] **Mobile Support**: Mobile browser automation
- [ ] **Parallel Execution**: Multi-browser sessions
- [ ] **Recording/Playback**: Action recording functionality
- [ ] **AI Integration**: Smart element detection
- [ ] **Performance Testing**: Load testing capabilities

---

Built with ❤️ for the web automation community. 