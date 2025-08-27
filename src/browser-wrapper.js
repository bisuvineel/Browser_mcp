/**
 * Browser automation wrapper class
 * Provides a high-level interface for browser automation with proper session management
 */

import pkg from 'selenium-webdriver'
import chrome from 'selenium-webdriver/chrome.js'
import firefox from 'selenium-webdriver/firefox.js'
import edge from 'selenium-webdriver/edge.js'
import fs from 'fs/promises'
import path from 'path'

import { BROWSER_CONFIGS, DEFAULT_CONFIG } from './config/browser-config.js'
import { BrowserError, WebDriverError, ScreenshotError, mapSeleniumError } from './utils/errors.js'
import {
  parseLocator,
  retry,
  shouldRetryOnError,
  formatCapabilities,
  getTimestamp,
  sanitizeFilename,
  logOperation
} from './utils/helpers.js'
const { Builder, until } = pkg

/**
 * Browser automation wrapper with enhanced functionality
 */
export class BrowserWrapper {
  constructor(config = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config }
    this.driver = null
    this.sessionId = null
    this.capabilities = null
    this.isHeadless = this.config.headless
    this._initialized = false
  }

  /**
   * Initializes the WebDriver instance
   * @param {string} browser - Browser name (chrome, firefox, edge)
   * @param {Object} options - Additional browser options
   * @returns {Promise<void>}
   */
  async initializeDriver(browser = this.config.browser, options = {}) {
    if (this._initialized && this.driver) {
      console.log('Driver already initialized, skipping...')
      return
    }

    try {
      logOperation('initializeDriver', { browser, headless: this.isHeadless })

      const browserConfig = BROWSER_CONFIGS[browser]
      if (!browserConfig) {
        throw new WebDriverError(`Unsupported browser: ${browser}`)
      }

      const builder = new Builder().forBrowser(browser)

      // Configure browser-specific options
      const browserOptions = this._createBrowserOptions(browser, browserConfig, options)
      this._setBrowserOptions(builder, browser, browserOptions)

      this.driver = await builder.build()

      // Get session info
      const session = await this.driver.getSession()
      this.sessionId = session.getId()
      this.capabilities = await this.driver.getCapabilities()

      // Configure timeouts and window
      await this._configureDriverDefaults()

      this._initialized = true

      logOperation('initializeDriver', { sessionId: this.sessionId }, 'success')
      console.log(`WebDriver initialized: ${formatCapabilities(this.capabilities)}`)
    } catch (error) {
      this._initialized = false
      throw mapSeleniumError(error, { operation: 'initializeDriver', browser })
    }
  }

  /**
   * Configure driver defaults (timeouts, window size)
   * @private
   */
  async _configureDriverDefaults() {
    // Set timeouts
    await this.driver.manage().setTimeouts({
      implicit: this.config.timeouts.implicit,
      pageLoad: this.config.timeouts.pageLoad,
      script: this.config.timeouts.script || this.config.timeouts.explicit
    })

    // Set window size
    if (this.config.windowSize) {
      await this.driver.manage().window().setRect({
        width: this.config.windowSize.width,
        height: this.config.windowSize.height
      })
    }
  }

  /**
   * Set browser options on builder
   * @private
   */
  _setBrowserOptions(builder, browser, browserOptions) {
    switch (browser) {
      case 'chrome':
        builder.setChromeOptions(browserOptions)
        break
      case 'firefox':
        builder.setFirefoxOptions(browserOptions)
        break
      case 'edge':
        builder.setEdgeOptions(browserOptions)
        break
      default:
        throw new WebDriverError(`Unsupported browser: ${browser}`)
    }
  }

  /**
   * Creates browser-specific options
   * @private
   */
  _createBrowserOptions(browser, browserConfig, additionalOptions) {
    const OptionsClass = this._getBrowserOptionsClass(browser)
    const options = new OptionsClass()

    // Add default options
    browserConfig.options.forEach(opt => options.addArguments(opt))

    // Handle headless mode
    this._configureHeadlessMode(options, browser, browserConfig)

    // Set preferences
    this._setBrowserPreferences(options, browser, browserConfig)

    // Apply additional options
    if (additionalOptions.arguments) {
      additionalOptions.arguments.forEach(arg => options.addArguments(arg))
    }

    return options
  }

  /**
   * Get browser options class
   * @private
   */
  _getBrowserOptionsClass(browser) {
    const optionsMap = {
      chrome: chrome.Options,
      firefox: firefox.Options,
      edge: edge.Options
    }

    const OptionsClass = optionsMap[browser]
    if (!OptionsClass) {
      throw new WebDriverError(`No options class found for browser: ${browser}`)
    }

    return OptionsClass
  }

  /**
   * Configure headless mode for browser
   * @private
   */
  _configureHeadlessMode(options, browser, browserConfig) {
    if (!this.isHeadless) return

    if (browser === 'firefox') {
      options.headless()
      options.windowSize({ width: 1920, height: 1080 })
    } else {
      // Chrome and Edge
      browserConfig.headlessOptions?.forEach(opt => options.addArguments(opt))
    }
  }

  /**
   * Set browser preferences
   * @private
   */
  _setBrowserPreferences(options, browser, browserConfig) {
    if (browser === 'firefox') {
      Object.entries(browserConfig.prefs || {}).forEach(([key, value]) => {
        options.setPreference(key, value)
      })
    } else {
      // Chrome and Edge
      options.setUserPreferences(browserConfig.prefs || {})
    }
  }

  /**
   * Navigates to a URL with retry logic
   * @param {string} url - URL to navigate to
   * @returns {Promise<string>} Current URL after navigation
   */
  async navigateTo(url) {
    this._ensureDriver()

    return retry(
      async() => {
        logOperation('navigateTo', { url })
        await this.driver.get(url)
        const currentUrl = await this.driver.getCurrentUrl()
        logOperation('navigateTo', { url, currentUrl }, 'success')
        return currentUrl
      },
      this.config.retryAttempts,
      this.config.retryDelay,
      shouldRetryOnError
    ).catch(error => {
      throw mapSeleniumError(error, { operation: 'navigateTo', url })
    })
  }

  /**
   * Navigates back in browser history
   * @returns {Promise<string>} Current URL after navigation
   */
  async goBack() {
    this._ensureDriver()

    try {
      await this.driver.navigate().back()
      return await this.driver.getCurrentUrl()
    } catch (error) {
      throw mapSeleniumError(error, { operation: 'goBack' })
    }
  }

  /**
   * Navigates forward in browser history
   * @returns {Promise<string>} Current URL after navigation
   */
  async goForward() {
    this._ensureDriver()

    try {
      await this.driver.navigate().forward()
      return await this.driver.getCurrentUrl()
    } catch (error) {
      throw mapSeleniumError(error, { operation: 'goForward' })
    }
  }

  /**
   * Refreshes the current page
   * @returns {Promise<string>} Current URL after refresh
   */
  async refresh() {
    this._ensureDriver()

    try {
      await this.driver.navigate().refresh()
      return await this.driver.getCurrentUrl()
    } catch (error) {
      throw mapSeleniumError(error, { operation: 'refresh' })
    }
  }

  /**
   * Gets the current URL
   * @returns {Promise<string>} Current URL
   */
  async getCurrentUrl() {
    this._ensureDriver()

    try {
      return await this.driver.getCurrentUrl()
    } catch (error) {
      throw mapSeleniumError(error, { operation: 'getCurrentUrl' })
    }
  }

  /**
   * Gets the page title
   * @returns {Promise<string>} Page title
   */
  async getTitle() {
    this._ensureDriver()

    try {
      return await this.driver.getTitle()
    } catch (error) {
      throw mapSeleniumError(error, { operation: 'getTitle' })
    }
  }

  /**
   * Finds a single element with enhanced error handling
   * @param {string} locator - Element locator
   * @returns {Promise<WebElement>} Found element
   */
  async findElement(locator) {
    this._ensureDriver()

    try {
      const by = parseLocator(locator)
      logOperation('findElement', { locator })
      const element = await this.driver.findElement(by)
      return element
    } catch (error) {
      throw mapSeleniumError(error, { operation: 'findElement', locator })
    }
  }

  /**
   * Finds multiple elements
   * @param {string} locator - Element locator
   * @returns {Promise<WebElement[]>} Array of found elements
   */
  async findElements(locator) {
    this._ensureDriver()

    try {
      const by = parseLocator(locator)
      logOperation('findElements', { locator })
      return await this.driver.findElements(by)
    } catch (error) {
      throw mapSeleniumError(error, { operation: 'findElements', locator })
    }
  }

  /**
   * Waits for an element to be present
   * @param {string} locator - Element locator
   * @param {number} timeout - Timeout in milliseconds
   * @returns {Promise<WebElement>} Found element
   */
  async waitForElement(locator, timeout = this.config.timeouts.explicit) {
    this._ensureDriver()

    try {
      const by = parseLocator(locator)
      logOperation('waitForElement', { locator, timeout })
      return await this.driver.wait(until.elementLocated(by), timeout)
    } catch (error) {
      throw mapSeleniumError(error, { operation: 'waitForElement', locator, timeout })
    }
  }

  /**
   * Waits for an element to be visible
   * @param {string} locator - Element locator
   * @param {number} timeout - Timeout in milliseconds
   * @returns {Promise<WebElement>} Found element
   */
  async waitForElementVisible(locator, timeout = this.config.timeouts.explicit) {
    this._ensureDriver()

    try {
      const element = await this.waitForElement(locator, timeout)
      await this.driver.wait(until.elementIsVisible(element), timeout)
      return element
    } catch (error) {
      throw mapSeleniumError(error, { operation: 'waitForElementVisible', locator, timeout })
    }
  }

  /**
   * Checks if an element exists
   * @param {string} locator - Element locator
   * @returns {Promise<boolean>} True if element exists
   */
  async elementExists(locator) {
    this._ensureDriver()

    try {
      const elements = await this.findElements(locator)
      return elements.length > 0
    } catch (error) {
      // Element not found is not an error for existence check
      return false
    }
  }

  /**
   * Clicks on an element with enhanced retry logic
   * @param {string} locator - Element locator
   * @returns {Promise<void>}
   */
  async clickElement(locator) {
    this._ensureDriver()

    return retry(
      async() => {
        const element = await this.waitForElementVisible(locator)
        await this.driver.wait(until.elementIsEnabled(element), this.config.timeouts.explicit)
        await element.click()
        logOperation('clickElement', { locator }, 'success')
      },
      this.config.retryAttempts,
      this.config.retryDelay,
      shouldRetryOnError
    ).catch(error => {
      throw mapSeleniumError(error, { operation: 'clickElement', locator })
    })
  }

  /**
   * Types text into an element with enhanced retry logic
   * @param {string} locator - Element locator
   * @param {string} text - Text to type
   * @param {boolean} clear - Whether to clear the field first
   * @returns {Promise<void>}
   */
  async typeText(locator, text, clear = true) {
    this._ensureDriver()

    return retry(
      async() => {
        const element = await this.waitForElementVisible(locator)
        await this.driver.wait(until.elementIsEnabled(element), this.config.timeouts.explicit)

        if (clear) {
          await element.clear()
        }

        await element.sendKeys(text)
        logOperation('typeText', { locator, textLength: text.length, clear }, 'success')
      },
      this.config.retryAttempts,
      this.config.retryDelay,
      shouldRetryOnError
    ).catch(error => {
      throw mapSeleniumError(error, { operation: 'typeText', locator })
    })
  }

  /**
   * Gets text content of an element
   * @param {string} locator - Element locator
   * @returns {Promise<string>} Element text
   */
  async getText(locator) {
    this._ensureDriver()

    try {
      const element = await this.waitForElementVisible(locator)
      const text = await element.getText()
      logOperation('getText', { locator, textLength: text.length }, 'success')
      return text
    } catch (error) {
      throw mapSeleniumError(error, { operation: 'getText', locator })
    }
  }

  /**
   * Gets an attribute value from an element
   * @param {string} locator - Element locator
   * @param {string} attribute - Attribute name
   * @returns {Promise<string>} Attribute value
   */
  async getAttribute(locator, attribute) {
    this._ensureDriver()

    try {
      const element = await this.waitForElementVisible(locator)
      const value = await element.getAttribute(attribute)
      logOperation('getAttribute', { locator, attribute }, 'success')
      return value
    } catch (error) {
      throw mapSeleniumError(error, { operation: 'getAttribute', locator, attribute })
    }
  }

  /**
   * Takes a screenshot with improved file handling
   * @param {string} filename - Optional filename for the screenshot
   * @returns {Promise<string>} Base64 encoded screenshot or file path
   */
  async takeScreenshot(filename = null) {
    this._ensureDriver()

    try {
      const screenshot = await this.driver.takeScreenshot()

      if (filename) {
        // Validate and secure the filename
        const validatedFilename = this._validateScreenshotFilename(filename)
        const timestamp = getTimestamp()
        const sanitized = sanitizeFilename(validatedFilename)
        const screenshotDir = './screenshots'

        // Additional security: ensure the path stays within screenshots directory
        const fullPath = path.resolve(screenshotDir, `${sanitized}_${timestamp}.png`)
        const screenshotDirResolved = path.resolve(screenshotDir)

        if (!fullPath.startsWith(screenshotDirResolved)) {
          throw new ScreenshotError('Invalid filename: path traversal detected', { filename })
        }

        // Ensure screenshots directory exists
        await fs.mkdir(screenshotDir, { recursive: true })
        await fs.writeFile(fullPath, screenshot, 'base64')

        logOperation('takeScreenshot', { filename: fullPath }, 'success')
        return fullPath
      } else {
        logOperation('takeScreenshot', { type: 'base64' }, 'success')
        return `data:image/png;base64,${screenshot}`
      }
    } catch (error) {
      throw new ScreenshotError(`Failed to take screenshot: ${error.message}`, { filename })
    }
  }

  /**
   * Validate screenshot filename for security
   * @private
   */
  _validateScreenshotFilename(filename) {
    if (!filename || typeof filename !== 'string') {
      throw new ScreenshotError('Filename must be a non-empty string')
    }

    // Check filename length
    if (filename.length > 100) {
      throw new ScreenshotError('Filename too long: maximum 100 characters allowed')
    }

    // Check for path traversal attempts
    const dangerousPatterns = [
      /\.\./, // Parent directory traversal
      /[/\\]/, // Path separators
      /^[.]/, // Hidden files
      // eslint-disable-next-line no-control-regex
      /[\u0000-\u001f]/, // Control characters
      /[<>:"|?*]/, // Invalid filename characters
      /^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])$/i // Windows reserved names
    ]

    for (const pattern of dangerousPatterns) {
      if (pattern.test(filename)) {
        throw new ScreenshotError(`Invalid filename: contains forbidden pattern ${pattern.source}`)
      }
    }

    return filename
  }

  /**
   * Executes JavaScript in the browser with better error handling
   * @param {string} script - JavaScript code to execute
   * @param {...any} args - Arguments to pass to the script
   * @returns {Promise<any>} Script execution result
   */
  async executeScript(script, ...args) {
    this._ensureDriver()

    try {
      const result = await this.driver.executeScript(script, ...args)
      logOperation(
        'executeScript',
        {
          scriptLength: script.length,
          argsCount: args.length
        },
        'success'
      )
      return result
    } catch (error) {
      throw mapSeleniumError(error, { operation: 'executeScript', script: script.substring(0, 100) })
    }
  }

  /**
   * Scrolls to an element
   * @param {string} locator - Element locator
   * @returns {Promise<void>}
   */
  async scrollToElement(locator) {
    this._ensureDriver()

    try {
      const element = await this.waitForElement(locator)
      await this.driver.executeScript('arguments[0].scrollIntoView({ behavior: "smooth", block: "center" });', element)
      logOperation('scrollToElement', { locator }, 'success')
    } catch (error) {
      throw mapSeleniumError(error, { operation: 'scrollToElement', locator })
    }
  }

  /**
   * Hovers over an element
   * @param {string} locator - Element locator
   * @returns {Promise<void>}
   */
  async hoverOverElement(locator) {
    this._ensureDriver()

    try {
      const element = await this.waitForElementVisible(locator)
      const actions = this.driver.actions({ async: true })
      await actions.move({ origin: element }).perform()
      logOperation('hoverOverElement', { locator }, 'success')
    } catch (error) {
      throw mapSeleniumError(error, { operation: 'hoverOverElement', locator })
    }
  }

  /**
   * Drags an element to another element
   * @param {string} sourceLocator - Source element locator
   * @param {string} targetLocator - Target element locator
   * @returns {Promise<void>}
   */
  async dragAndDrop(sourceLocator, targetLocator) {
    this._ensureDriver()

    try {
      const [sourceElement, targetElement] = await Promise.all([
        this.waitForElementVisible(sourceLocator),
        this.waitForElementVisible(targetLocator)
      ])

      const actions = this.driver.actions({ async: true })
      await actions.dragAndDrop(sourceElement, targetElement).perform()

      logOperation('dragAndDrop', { sourceLocator, targetLocator }, 'success')
    } catch (error) {
      throw mapSeleniumError(error, { operation: 'dragAndDrop', sourceLocator, targetLocator })
    }
  }

  /**
   * Switches to a window by handle or index
   * @param {string|number} windowIdentifier - Window handle or index
   * @returns {Promise<void>}
   */
  async switchToWindow(windowIdentifier) {
    this._ensureDriver()

    try {
      const handles = await this.driver.getAllWindowHandles()

      if (typeof windowIdentifier === 'number') {
        if (windowIdentifier < 0 || windowIdentifier >= handles.length) {
          throw new BrowserError(`Invalid window index: ${windowIdentifier}. Available windows: ${handles.length}`)
        }
        await this.driver.switchTo().window(handles[windowIdentifier])
      } else {
        await this.driver.switchTo().window(windowIdentifier)
      }

      logOperation('switchToWindow', { windowIdentifier, totalWindows: handles.length }, 'success')
    } catch (error) {
      throw mapSeleniumError(error, { operation: 'switchToWindow', windowIdentifier })
    }
  }

  /**
   * Closes the current browser window
   * @returns {Promise<void>}
   */
  async closeWindow() {
    this._ensureDriver()

    try {
      await this.driver.close()
      logOperation('closeWindow', {}, 'success')
    } catch (error) {
      throw mapSeleniumError(error, { operation: 'closeWindow' })
    }
  }

  /**
   * Quits the WebDriver session with proper cleanup
   * @returns {Promise<void>}
   */
  async quit() {
    if (this.driver) {
      try {
        await this.driver.quit()
        logOperation('quit', { sessionId: this.sessionId }, 'success')
      } catch (error) {
        console.warn('Error during driver quit:', error.message)
      } finally {
        this._cleanup()
      }
    }
  }

  /**
   * Cleanup internal state
   * @private
   */
  _cleanup() {
    this.driver = null
    this.sessionId = null
    this.capabilities = null
    this._initialized = false
  }

  /**
   * Sets window size
   * @param {number} width - Window width
   * @param {number} height - Window height
   * @returns {Promise<void>}
   */
  async setWindowSize(width, height) {
    this._ensureDriver()

    try {
      await this.driver.manage().window().setRect({ width, height })
      logOperation('setWindowSize', { width, height }, 'success')
    } catch (error) {
      throw mapSeleniumError(error, { operation: 'setWindowSize', width, height })
    }
  }

  /**
   * Gets current window handles
   * @returns {Promise<string[]>} Array of window handles
   */
  async getWindowHandles() {
    this._ensureDriver()

    try {
      return await this.driver.getAllWindowHandles()
    } catch (error) {
      throw mapSeleniumError(error, { operation: 'getWindowHandles' })
    }
  }

  /**
   * Checks if the driver is initialized
   * @private
   */
  _ensureDriver() {
    if (!this.driver || !this._initialized) {
      throw new WebDriverError('WebDriver not initialized. Call initializeDriver() first.')
    }
  }

  /**
   * Gets driver information with enhanced details
   * @returns {Object} Driver session information
   */
  getSessionInfo() {
    let caps = null
    if (this.capabilities) {
      try {
        // Try different ways to extract capabilities
        if (typeof this.capabilities.toJSON === 'function') {
          caps = this.capabilities.toJSON()
        } else if (this.capabilities.map_) {
          // Handle Map-like objects
          caps = Object.fromEntries(this.capabilities.map_)
        } else {
          // Fallback to string representation
          caps = this.capabilities.toString()
        }
      } catch (error) {
        caps = 'Unable to serialize capabilities'
      }
    }

    return {
      sessionId: this.sessionId,
      capabilities: caps,
      isInitialized: this._initialized && !!this.driver,
      config: {
        browser: this.config.browser,
        headless: this.isHeadless,
        windowSize: this.config.windowSize,
        timeouts: this.config.timeouts
      }
    }
  }
}
