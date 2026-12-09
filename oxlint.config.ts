import { defineConfig } from 'oxlint'
import core from 'ultracite/oxlint/core'
import vitest from 'ultracite/oxlint/vitest'

// Ultracite sets its vitest rules in a test-file override, which wins over `rules` below.
const tests = {
  ...vitest,
  overrides: vitest.overrides.map(override => ({
    ...override,
    rules: {
      ...override.rules,
      // The suite asserts on whole rendered alerts, so many tests hold more than five expects.
      'vitest/max-expects': 'off',
      // toBe(false) also fails on undefined, 0 and ''. toBeFalsy() accepts them.
      'vitest/prefer-to-be-falsy': 'off',
    },
  })),
}

export default defineConfig({
  env: core.env,
  extends: [core, tests],
  ignorePatterns: core.ignorePatterns,
  rules: {
    'no-undef': 'error',
    // oxfmt sortImports orders whole import lines, not the names inside braces.
    'sort-imports': ['error', { ignoreCase: true, ignoreDeclarationSort: true }],
    // Overrides Ultracite's func-style: expression.
    'func-style': ['error', 'declaration', { allowArrowFunctions: true }],
  },
})
