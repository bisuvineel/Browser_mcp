/**
 * Navigation tools for Selenium MCP server
 * Handles URL navigation, browser history, and page operations
 */

import { validateParams } from '../utils/helpers.js'

/**
 * Tool definitions for navigation operations
 */
export const navigationTools = {
  navigate_to: {
    name: 'navigate_to',
    description: 'Navigate to a specific URL',
    inputSchema: {
      type: 'object',
      properties: {
        url: {
          type: 'string',
          description: 'URL to navigate to (must include protocol, e.g., https://example.com)'
        }
      },
      required: ['url']
    }
  },

  go_back: {
    name: 'go_back',
    description: 'Navigate back in browser history',
    inputSchema: {
      type: 'object',
      properties: {},
      required: []
    }
  },

  go_forward: {
    name: 'go_forward',
    description: 'Navigate forward in browser history',
    inputSchema: {
      type: 'object',
      properties: {},
      required: []
    }
  },

  refresh_page: {
    name: 'refresh_page',
    description: 'Refresh the current page',
    inputSchema: {
      type: 'object',
      properties: {},
      required: []
    }
  },

  get_current_url: {
    name: 'get_current_url',
    description: 'Get the current page URL',
    inputSchema: {
      type: 'object',
      properties: {},
      required: []
    }
  },

  get_page_title: {
    name: 'get_page_title',
    description: 'Get the current page title',
    inputSchema: {
      type: 'object',
      properties: {},
      required: []
    }
  }
}

/**
 * Navigation tool implementations
 */
export class NavigationTools {
  constructor(browserWrapper) {
    this.browser = browserWrapper
  }

  /**
   * Navigate to a URL
   * @param {Object} params - Tool parameters
   * @param {string} params.url - URL to navigate to
   * @returns {Promise<Object>} Result with current URL
   */
  async navigateTo(params) {
    validateParams(params, {
      url: {
        required: true,
        type: 'string',
        pattern: /^https?:\/\/.+/
      }
    })

    const currentUrl = await this.browser.navigateTo(params.url)

    return {
      success: true,
      message: `Successfully navigated to ${params.url}`,
      data: {
        requestedUrl: params.url,
        currentUrl,
        timestamp: new Date().toISOString()
      }
    }
  }

  /**
   * Navigate back in browser history
   * @returns {Promise<Object>} Result with current URL
   */
  async goBack() {
    const currentUrl = await this.browser.goBack()

    return {
      success: true,
      message: 'Successfully navigated back',
      data: {
        currentUrl,
        timestamp: new Date().toISOString()
      }
    }
  }

  /**
   * Navigate forward in browser history
   * @returns {Promise<Object>} Result with current URL
   */
  async goForward() {
    const currentUrl = await this.browser.goForward()

    return {
      success: true,
      message: 'Successfully navigated forward',
      data: {
        currentUrl,
        timestamp: new Date().toISOString()
      }
    }
  }

  /**
   * Refresh the current page
   * @returns {Promise<Object>} Result with current URL
   */
  async refreshPage() {
    const currentUrl = await this.browser.refresh()

    return {
      success: true,
      message: 'Successfully refreshed page',
      data: {
        currentUrl,
        timestamp: new Date().toISOString()
      }
    }
  }

  /**
   * Get the current URL
   * @returns {Promise<Object>} Result with current URL
   */
  async getCurrentUrl() {
    const currentUrl = await this.browser.getCurrentUrl()

    return {
      success: true,
      message: 'Successfully retrieved current URL',
      data: {
        currentUrl,
        timestamp: new Date().toISOString()
      }
    }
  }

  /**
   * Get the page title
   * @returns {Promise<Object>} Result with page title
   */
  async getPageTitle() {
    const title = await this.browser.getTitle()

    return {
      success: true,
      message: 'Successfully retrieved page title',
      data: {
        title,
        timestamp: new Date().toISOString()
      }
    }
  }
}
