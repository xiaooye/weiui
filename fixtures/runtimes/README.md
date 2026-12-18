# Runtime consumption fixtures

Tiny apps, one per runtime, that consume WeiUI the way a user does: from the published package's packed tarball, installed into a scratch project outside the workspace (`scripts/lib/assembled.mjs`), never through workspace links. They are not showcase apps.

They are written with the internal unit names (`@weiui/react`); the checks pass them through the same public-name step as the docs, so they import `@wx-dev/ui/react` and the published name is spelled in one place (`packages/ui/package.json`).

- `pnpm check:fixtures`: every fixture type-checks under `moduleResolution` `bundler` and `node16`; a React app importing only `Button` bundles without the AI components, the other runtimes or the icons; without the integrations' optional peers `/react` still works and `/react/editor`, `/react/chart`, `/react/data-table` fail on import, naming what to install; the CLI and the MCP server run from their tarballs.
  - The same scratch project consumes `exportCode(renderPlan(createDocument("en")), target)` from the built Composer engine for all four runtimes. The generated files already use public imports. React TSX is type-checked and bundled. Vue and Svelte compile as complete components with their native compilers; TypeScript checks their script blocks, not template bindings. For Elements only the inline module is type-checked and bundled, not the HTML. These builds do not run a browser or verify interaction or styling.
- `pnpm check:ssr`: every JavaScript subpath imports in Node without touching browser globals, and the React, Vue and Svelte fixtures render on the server.

A registry install is not possible offline, so the scratch project gets each tarball unpacked into its `node_modules` and every dependency and peer the tarball's manifest declares linked from the workspace's installed copy, after checking the version is in the declared range. A dependency the manifest forgets does not resolve there, as it would not for a user.
