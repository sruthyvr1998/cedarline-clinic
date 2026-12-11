import nextJest from "next/jest.js";

// next/jest compiles TypeScript and JSX the same way as Next.js.
const createJestConfig = nextJest({ dir: "./" });

/** @type {import('jest').Config} */
const config = {
  testEnvironment: "jsdom", // a pretend browser, so components can be rendered in tests
  setupFilesAfterEnv: ["<rootDir>/jest.setup.ts"],
  moduleNameMapper: {
    "^@/(.*)$": "<rootDir>/src/$1",
    // "server-only" throws outside Next.js server code; tests run that code directly.
    "^server-only$": "<rootDir>/node_modules/server-only/empty.js",
  },
  coverageProvider: "v8",
  collectCoverageFrom: [
    "src/{components,lib}/**/*.{ts,tsx}",
    "src/app/**/{actions,route,error}.{ts,tsx}",
    "src/proxy.ts",
    "widget/src/**/*.{ts,tsx}",
    "!widget/src/index.ts", // the script entry point: only runs in a real page
    "!**/*.d.ts",
  ],
};

export default createJestConfig(config);
