import nextCoreWebVitals from "eslint-config-next/core-web-vitals";

// Flat config (ESLint 9). The durable answer to the 6.24.0 filter crash: a hook
// declared after an early return (React #300) is caught statically by
// react-hooks/rules-of-hooks, kept at "error" below. See
// docs/BUGHUNT_2026-08-25_matrix-filter-crash.md (Finding 3).
const eslintConfig = [
  // .claude/worktrees: other sessions' checkouts (and their build output) inside this repo.
  { ignores: [".next/**", ".next-*/**", "node_modules/**", "storage/**", "drizzle/**", ".claude/worktrees/**"] },
  ...nextCoreWebVitals,
  {
    rules: {
      "react-hooks/rules-of-hooks": "error",
      // New in eslint-plugin-react-hooks 7 (Next 16). Existing code was written before
      // them: warn until the findings are worked through (tasks/todo.md tech debt).
      "react-hooks/set-state-in-effect": "warn",
      "react-hooks/refs": "warn",
      "react-hooks/immutability": "warn",
      "react-hooks/preserve-manual-memoization": "warn",
    },
  },
  {
    // A route test calls its handler with a real NextRequest. An object literal cast to
    // NextRequest has no body stream and no abort signal, which the route wrappers read
    // (src/lib/body-limit.ts): 95 tests broke that way in the body-limit S2 (2026-12-17).
    files: ["tests/**"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector:
            "TSAsExpression[typeAnnotation.typeName.name='NextRequest'] > TSAsExpression[typeAnnotation.type='TSUnknownKeyword']",
          message: "Build a real `new NextRequest(url, init)`, not an object cast to NextRequest.",
        },
        {
          selector: "TSAsExpression[typeAnnotation.typeName.name='NextRequest'] > ObjectExpression",
          message: "Build a real `new NextRequest(url, init)`, not an object cast to NextRequest.",
        },
      ],
    },
  },
];

export default eslintConfig;
