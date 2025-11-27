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
    "\\.(css|less|scss|sass)$": "identity-obj-proxy",
  },
  setupFilesAfterEnv: ["<rootDir>/jest.setup.cjs"],
  testPathIgnorePatterns: ["/node_modules/", "/.next/"],
};

module.exports = config;
