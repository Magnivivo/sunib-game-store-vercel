/** @type {import("jest").Config} */
export default {
  testEnvironment: 'node',
  extensionsToTreatAsEsm: ['.ts'],
  moduleNameMapper: {
    '^(\\.{1,2}/.*)\\.js$': '$1',
  },
  transform: {
    '^.+\\.tsx?$': '<rootDir>/jest.transformer.cjs',
  },
  testMatch: ['**/*.spec.ts', '**/*.test.ts'],
};
