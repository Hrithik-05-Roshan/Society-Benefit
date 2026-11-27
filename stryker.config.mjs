/** @type {import('@stryker-mutator/core').PartialStrykerOptions} */
const config = {
  packageManager: 'npm',
  reporters: ['progress', 'clear-text', 'json'],
  testRunner: 'vitest',
  coverageAnalysis: 'perTest',
  mutate: [
    'src/domain/policies/**/*.ts',
    'src/domain/services/**/*.ts',
    'src/shared/validation/**/*.ts',
  ],
  thresholds: {
    high: 90,
    low: 85,
    break: 85,
  },
  vitest: {
    configFile: 'vitest.config.ts',
  },
  timeoutMS: 20000,
};

export default config;
