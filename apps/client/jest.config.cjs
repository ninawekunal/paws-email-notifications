const path = require("path");

module.exports = {
  rootDir: path.resolve(__dirname),
  testEnvironment: "jsdom",
  clearMocks: true,
  collectCoverage: false,
  collectCoverageFrom: [
    "src/components/**/*.{ts,tsx}",
    "src/views/**/*.{ts,tsx}",
    "src/providers/**/*.{ts,tsx}",
    "src/routes/**/*.{ts,tsx}",
    "src/shared/navigation.tsx",
    "src/stores/dashboard.store.tsx",
    "!src/**/*.test.{ts,tsx}",
  ],
  coverageReporters: ["text", "lcov"],
  coverageThreshold: {
    global: {
      branches: 95,
      functions: 95,
      lines: 95,
      statements: 95,
    },
  },
  moduleFileExtensions: ["ts", "tsx", "js", "jsx", "json"],
  moduleNameMapper: {
    "^@paws/contracts$": "<rootDir>/../../packages/contracts/src/index.ts",
    "^(\\.{1,2}/.*)\\.js$": "$1",
    "\\.(css|less|scss|sass)$": "<rootDir>/src/test/styleMock.ts",
  },
  setupFiles: ["<rootDir>/src/test/polyfills.ts"],
  setupFilesAfterEnv: ["<rootDir>/src/test/setupTests.ts"],
  testMatch: ["<rootDir>/src/**/*.test.{ts,tsx}"],
  transform: {
    "^.+\\.(t|j)sx?$": [
      "@swc/jest",
      {
        jsc: {
          parser: {
            syntax: "typescript",
            tsx: true,
          },
          target: "es2022",
          transform: {
            react: {
              runtime: "automatic",
            },
          },
        },
        module: {
          type: "commonjs",
        },
      },
    ],
  },
};
