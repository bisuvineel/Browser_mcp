module.exports = {
  env: {
    es2022: true,
    node: true
  },
  extends: [
    'standard'
  ],
  parserOptions: {
    ecmaVersion: 'latest',
    sourceType: 'module'
  },
  rules: {
    // Allow console statements for logging
    'no-console': 'off',
    
    // Enforce consistent spacing
    'space-before-function-paren': ['error', 'never'],
    
    // Allow async functions without await
    'require-await': 'off',
    
    // Allow unused vars if they start with underscore
    'no-unused-vars': ['error', { 'argsIgnorePattern': '^_' }],
    
    // Prefer const for immutable variables
    'prefer-const': 'error',
    
    // Require semicolons
    'semi': ['error', 'never'],
    
    // Allow trailing commas in multiline structures
    'comma-dangle': ['error', 'never'],
    
    // Enforce consistent quotes
    'quotes': ['error', 'single'],
    
    // Allow multiple classes per file
    'max-classes-per-file': 'off',
    
    // Allow longer line lengths for readability
    'max-len': ['warn', { 'code': 120, 'ignoreComments': true }]
  },
  overrides: [
    {
      // Specific rules for test files if added later
      files: ['**/*.test.js', '**/*.spec.js'],
      rules: {
        'no-console': 'off'
      }
    },
    {
      // Specific rules for example files
      files: ['examples/**/*.js'],
      rules: {
        'no-console': 'off',
        'no-unused-vars': 'warn'
      }
    }
  ]
} 