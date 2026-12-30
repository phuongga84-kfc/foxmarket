import { defineConfig } from 'vitest/config'
export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    hookTimeout: 120000,
    testTimeout: 40000,
    fileParallelism: false,
  },
})
