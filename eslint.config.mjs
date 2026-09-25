import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // This app doesn't use the React Compiler, and the standard SSR-safe pattern for
      // client-only state (theme/localStorage/matchMedia) is a mount effect that calls
      // setState once real browser data is available - that's a correct, idiomatic use
      // of useEffect here, not a bug this rule should block on.
      "react-hooks/set-state-in-effect": "warn",
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Vendored third-party static assets served as-is (e.g. the Draco 3D decoder) - not
    // app source, never meant to be linted.
    "public/**",
  ]),
]);

export default eslintConfig;
