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

// next-intl and the libraries it uses are published only as ES modules. Jest loads files
// as CommonJS, so these packages must be compiled like our own code instead of skipped.
// next/jest already compiles a few packages (geist, parts of next); this one rule keeps
// those and adds ours, replacing next/jest's own node_modules rules.
const compiledPackages = [
  "geist",
  "next/dist/client",
  "next/dist/shared/lib",
  "next/src/client",
  "next/src/shared/lib",
  "next-intl",
  "use-intl",
  "intl-messageformat",
  "@formatjs",
  "@eloqnt",
];

export default async function jestConfig() {
  const resolved = await createJestConfig(config)();
  return {
    ...resolved,
    transformIgnorePatterns: [
      `/node_modules/(?!(${compiledPackages.join("|")})/)`,
      ...resolved.transformIgnorePatterns.filter((pattern) => !pattern.includes("node_modules")),
    ],
  };
}
