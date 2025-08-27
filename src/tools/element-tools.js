/**
 * Element interaction tools for Selenium MCP server
 * Handles element finding, interaction, and data extraction
 */

import { validateParams } from '../utils/helpers.js'

/**
 * Tool definitions for element operations
 */
export const elementTools = {
  find_element: {
    name: 'find_element',
    description: 'Find a single element on the page using various locator strategies',
    inputSchema: {
      type: 'object',
      properties: {
        locator: {
          type: 'string',
          description: 'Element locator (e.g., "css:.button", "xpath://button", "id:submit-btn")'
        }
      },
      required: ['locator']
    }
  },

  find_elements: {
    name: 'find_elements',
    description: 'Find multiple elements on the page using various locator strategies',
    inputSchema: {
      type: 'object',
      properties: {
        locator: {
          type: 'string',
          description: 'Element locator (e.g., "css:.button", "xpath://button", "id:submit-btn")'
        }
      },
      required: ['locator']
    }
  },

  wait_for_element: {
    name: 'wait_for_element',
    description: 'Wait for an element to be present and visible on the page',
    inputSchema: {
      type: 'object',
      properties: {
        locator: {
          type: 'string',
          description: 'Element locator (e.g., "css:.button", "xpath://button", "id:submit-btn")'
        },
        timeout: {
          type: 'number',
          description: 'Timeout in milliseconds (default: 30000)',
          minimum: 1000,
          maximum: 120000
        }
      },
      required: ['locator']
    }
  },

  element_exists: {
    name: 'element_exists',
    description: 'Check if an element exists on the page',
    inputSchema: {
      type: 'object',
      properties: {
        locator: {
          type: 'string',
          description: 'Element locator (e.g., "css:.button", "xpath://button", "id:submit-btn")'
        }
      },
      required: ['locator']
    }
  },

  click_element: {
    name: 'click_element',
    description: 'Click on an element',
    inputSchema: {
      type: 'object',
      properties: {
        locator: {
          type: 'string',
          description: 'Element locator (e.g., "css:.button", "xpath://button", "id:submit-btn")'
        }
      },
      required: ['locator']
    }
  },

  type_text: {
    name: 'type_text',
    description: 'Type text into an input field or textarea',
    inputSchema: {
      type: 'object',
      properties: {
        locator: {
          type: 'string',
          description: 'Element locator (e.g., "css:#username", "xpath://input", "id:password")'
        },
        text: {
          type: 'string',
          description: 'Text to type into the element'
        },
        clear: {
          type: 'boolean',
          description: 'Whether to clear the field before typing (default: true)'
        }
      },
      required: ['locator', 'text']
    }
  },

  clear_field: {
    name: 'clear_field',
    description: 'Clear the content of an input field or textarea',
    inputSchema: {
      type: 'object',
      properties: {
        locator: {
          type: 'string',
          description: 'Element locator (e.g., "css:#username", "xpath://input", "id:password")'
        }
      },
      required: ['locator']
    }
  },

  submit_form: {
    name: 'submit_form',
    description: 'Submit a form by clicking submit button or pressing Enter',
    inputSchema: {
      type: 'object',
      properties: {
        locator: {
          type: 'string',
          description: 'Form or submit button locator (e.g., "css:form", "xpath://form", "id:submit-btn")'
        }
      },
      required: ['locator']
    }
  },

  get_text: {
    name: 'get_text',
    description: 'Get the visible text content of an element',
    inputSchema: {
      type: 'object',
      properties: {
        locator: {
          type: 'string',
          description: 'Element locator (e.g., "css:.message", "xpath://div", "id:result")'
        }
      },
      required: ['locator']
    }
  },

  get_attribute: {
    name: 'get_attribute',
    description: 'Get an attribute value from an element',
    inputSchema: {
      type: 'object',
      properties: {
        locator: {
          type: 'string',
          description: 'Element locator (e.g., "css:input", "xpath://img", "id:link")'
        },
        attribute: {
          type: 'string',
          description: 'Attribute name (e.g., "href", "src", "value", "class")'
        }
      },
      required: ['locator', 'attribute']
    }
  }
}

/**
 * Element tool implementations
 */
export class ElementTools {
  constructor(browserWrapper) {
    this.browser = browserWrapper
  }

  /**
   * Find a single element
   * @param {Object} params - Tool parameters
   * @param {string} params.locator - Element locator
   * @returns {Promise<Object>} Result with element found status
   */
  async findElement(params) {
    validateParams(params, {
      locator: { required: true, type: 'string' }
    })

    const element = await this.browser.findElement(params.locator)
    const tagName = await element.getTagName()

    return {
      success: true,
      message: `Successfully found element with locator: ${params.locator}`,
      data: {
        locator: params.locator,
        tagName,
        found: true,
        timestamp: new Date().toISOString()
      }
    }
  }

  /**
   * Find multiple elements
   * @param {Object} params - Tool parameters
   * @param {string} params.locator - Element locator
   * @returns {Promise<Object>} Result with elements found
   */
  async findElements(params) {
    validateParams(params, {
      locator: { required: true, type: 'string' }
    })

    const elements = await this.browser.findElements(params.locator)
    const elementData = []

    for (let i = 0; i < elements.length; i++) {
      const tagName = await elements[i].getTagName()
      elementData.push({
        index: i,
        tagName
      })
    }

    return {
      success: true,
      message: `Found ${elements.length} elements with locator: ${params.locator}`,
      data: {
        locator: params.locator,
        count: elements.length,
        elements: elementData,
        timestamp: new Date().toISOString()
      }
    }
  }

  /**
   * Wait for an element to be present and visible
   * @param {Object} params - Tool parameters
   * @param {string} params.locator - Element locator
   * @param {number} params.timeout - Timeout in milliseconds
   * @returns {Promise<Object>} Result with element wait status
   */
  async waitForElement(params) {
    validateParams(params, {
      locator: { required: true, type: 'string' },
      timeout: { type: 'number', min: 1000, max: 120000 }
    })

    const timeout = params.timeout || 30000
    const element = await this.browser.waitForElementVisible(params.locator, timeout)
    const tagName = await element.getTagName()

    return {
      success: true,
      message: `Element became visible within ${timeout}ms`,
      data: {
        locator: params.locator,
        tagName,
        timeout,
        timestamp: new Date().toISOString()
      }
    }
  }

  /**
   * Check if an element exists
   * @param {Object} params - Tool parameters
   * @param {string} params.locator - Element locator
   * @returns {Promise<Object>} Result with existence status
   */
  async elementExists(params) {
    validateParams(params, {
      locator: { required: true, type: 'string' }
    })

    const exists = await this.browser.elementExists(params.locator)

    return {
      success: true,
      message: `Element ${exists ? 'exists' : 'does not exist'}`,
      data: {
        locator: params.locator,
        exists,
        timestamp: new Date().toISOString()
      }
    }
  }

  /**
   * Click on an element
   * @param {Object} params - Tool parameters
   * @param {string} params.locator - Element locator
   * @returns {Promise<Object>} Result with click status
   */
  async clickElement(params) {
    validateParams(params, {
      locator: { required: true, type: 'string' }
    })

    await this.browser.clickElement(params.locator)

    return {
      success: true,
      message: `Successfully clicked element: ${params.locator}`,
      data: {
        locator: params.locator,
        action: 'click',
        timestamp: new Date().toISOString()
      }
    }
  }

  /**
   * Type text into an element
   * @param {Object} params - Tool parameters
   * @param {string} params.locator - Element locator
   * @param {string} params.text - Text to type
   * @param {boolean} params.clear - Whether to clear first
   * @returns {Promise<Object>} Result with type status
   */
  async typeText(params) {
    validateParams(params, {
      locator: { required: true, type: 'string' },
      text: { required: true, type: 'string' },
      clear: { type: 'boolean' }
    })

    const clear = params.clear !== undefined ? params.clear : true
    await this.browser.typeText(params.locator, params.text, clear)

    return {
      success: true,
      message: `Successfully typed text into element: ${params.locator}`,
      data: {
        locator: params.locator,
        textLength: params.text.length,
        cleared: clear,
        action: 'type',
        timestamp: new Date().toISOString()
      }
    }
  }

  /**
   * Clear a field
   * @param {Object} params - Tool parameters
   * @param {string} params.locator - Element locator
   * @returns {Promise<Object>} Result with clear status
   */
  async clearField(params) {
    validateParams(params, {
      locator: { required: true, type: 'string' }
    })

    const element = await this.browser.waitForElementVisible(params.locator)
    await element.clear()

    return {
      success: true,
      message: `Successfully cleared field: ${params.locator}`,
      data: {
        locator: params.locator,
        action: 'clear',
        timestamp: new Date().toISOString()
      }
    }
  }

  /**
   * Submit a form
   * @param {Object} params - Tool parameters
   * @param {string} params.locator - Form or submit button locator
   * @returns {Promise<Object>} Result with submit status
   */
  async submitForm(params) {
    validateParams(params, {
      locator: { required: true, type: 'string' }
    })

    const element = await this.browser.waitForElementVisible(params.locator)
    const tagName = await element.getTagName()

    if (tagName.toLowerCase() === 'form') {
      await element.submit()
    } else {
      await element.click()
    }

    return {
      success: true,
      message: `Successfully submitted form: ${params.locator}`,
      data: {
        locator: params.locator,
        method: tagName.toLowerCase() === 'form' ? 'submit' : 'click',
        action: 'submit',
        timestamp: new Date().toISOString()
      }
    }
  }

  /**
   * Get text content of an element
   * @param {Object} params - Tool parameters
   * @param {string} params.locator - Element locator
   * @returns {Promise<Object>} Result with text content
   */
  async getText(params) {
    validateParams(params, {
      locator: { required: true, type: 'string' }
    })

    const text = await this.browser.getText(params.locator)

    return {
      success: true,
      message: `Successfully retrieved text from element: ${params.locator}`,
      data: {
        locator: params.locator,
        text,
        length: text.length,
        timestamp: new Date().toISOString()
      }
    }
  }

  /**
   * Get attribute value from an element
   * @param {Object} params - Tool parameters
   * @param {string} params.locator - Element locator
   * @param {string} params.attribute - Attribute name
   * @returns {Promise<Object>} Result with attribute value
   */
  async getAttribute(params) {
    validateParams(params, {
      locator: { required: true, type: 'string' },
      attribute: { required: true, type: 'string' }
    })

    const value = await this.browser.getAttribute(params.locator, params.attribute)

    return {
      success: true,
      message: `Successfully retrieved attribute '${params.attribute}' from element: ${params.locator}`,
      data: {
        locator: params.locator,
        attribute: params.attribute,
        value,
        timestamp: new Date().toISOString()
      }
    }
  }
}
