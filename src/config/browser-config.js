/**
 * Browser configuration for Selenium WebDriver
 * Supports Chrome, Firefox, and Edge browsers with various options
 */

export const DEFAULT_TIMEOUTS = {
  implicit: 10000,
  explicit: 30000,
  pageLoad: 60000,
  script: 30000
}

export const BROWSER_CONFIGS = {
  chrome: {
    name: 'chrome',
    options: [
      '--no-sandbox',
      '--disable-dev-shm-usage',
      '--disable-gpu',
      '--disable-extensions',
      '--disable-background-timer-throttling',
      '--disable-backgrounding-occluded-windows',
      '--disable-renderer-backgrounding'
    ],
    headlessOptions: ['--headless=new', '--window-size=1920,1080'],
    prefs: {
      'download.default_directory': './downloads',
      'download.prompt_for_download': false,
      'download.directory_upgrade': true,
      'safebrowsing.enabled': true
    }
  },
  firefox: {
    name: 'firefox',
    options: ['--no-sandbox', '--disable-dev-shm-usage'],
    headlessOptions: ['--headless', '--width=1920', '--height=1080'],
    prefs: {
      'browser.download.folderList': 2,
      'browser.download.manager.showWhenStarting': false,
      'browser.download.dir': './downloads',
      'browser.helperApps.neverAsk.saveToDisk': 'application/pdf,application/octet-stream'
    }
  },
  edge: {
    name: 'MicrosoftEdge',
    options: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--disable-extensions'],
    headlessOptions: ['--headless=new', '--window-size=1920,1080'],
    prefs: {
      'download.default_directory': './downloads',
      'download.prompt_for_download': false,
      'safebrowsing.enabled': true
    }
  }
}

export const DEFAULT_CONFIG = {
  browser: 'chrome',
  headless: false,
  windowSize: { width: 1920, height: 1080 },
  timeouts: DEFAULT_TIMEOUTS,
  implicitWait: DEFAULT_TIMEOUTS.implicit,
  retryAttempts: 3,
  retryDelay: 1000,
  screenshotOnFailure: true,
  loggingLevel: 'INFO'
}
