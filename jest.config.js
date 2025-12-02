/** @type {import('jest').Config} */
const config = {
  testEnvironment: "jsdom",

  preset: 'ts-jest',
  transform: {
    "^.+\\.(ts|tsx)$": ["ts-jest", { 
      tsconfig: {
        jsx: "react",
        esModuleInterop: true,
        allowSyntheticDefaultImports: true,
      }
    }],
  },

  moduleNameMapper: {
    "^@/(.*)$": "<rootDir>/$1",
    "^.+\\.module\\.(css|sass|scss)$": "identity-obj-proxy",
    "^.+\\.(css|sass|scss)$": "identity-obj-proxy",
  },

  setupFilesAfterEnv: ["<rootDir>/jest.setup.cjs"],

  testPathIgnorePatterns: ["/node_modules/", "/.next/"],

  // ⭐ TEST ALL test files
  testMatch: [
    "**/__tests__/**/*.[jt]s?(x)",
    "**/?(*.)+(test).[tj]s?(x)"
  ],

  // ⭐ INCLUDE ALL CODE FOR COVERAGE, EVEN WITHOUT TESTS
  collectCoverage: true,
  collectCoverageFrom: [
    "app/**/*.{ts,tsx}",
    "components/**/*.{ts,tsx}",
    "lib/**/*.{ts,tsx}",
    "hooks/**/*.{ts,tsx}",
    "utils/**/*.{ts,tsx}",
    "!**/*.d.ts",
    "!**/node_modules/**",
    "!**/.next/**"
  ],

  coverageReporters: ["text", "lcov"],
};

module.exports = config;
