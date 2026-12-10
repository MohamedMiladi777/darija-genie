// Next.js runs this file in the browser before the app starts.
//
// In development it lets coding agents read the React component tree, props,
// hooks and render times through the Chrome DevTools MCP server (.mcp.json).
// The tools only work if they load before the app, so this must be a plain
// `require`: `import()` would finish too late, and a top-level `import` would
// also ship the package to production. Next.js removes this block from
// production builds because NODE_ENV is known at build time.
if (process.env.NODE_ENV === "development") {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { register } = require("react-devtools-cdt-mcp")
  const { facade } = register()

  // Next.js draws its development overlay with a separate copy of React that
  // starts before this file. The package (0.1.0) knows nothing about that copy
  // and every tool fails as soon as it renders, so its renders are skipped.
  const { hook, rendererInternals } = facade
  const recordRender = hook.onCommitFiberRoot
  hook.onCommitFiberRoot = (rendererId: number, ...rest: unknown[]) => {
    if (rendererInternals.has(rendererId)) {
      recordRender.call(hook, rendererId, ...rest)
    }
  }
}

// Marks this file as a module for TypeScript.
export {}
