# BitChord PC custom build

Based on TeamBitChord/BitChord-PC at 4fa90c32383839963c84ea8b2722350d0571f32e.

Extract the whole archive. On Linux run ./BitChord inside the extracted BitChord directory. On Windows run BitChord.exe without renaming it. The cross-compiled WASAPI module imports Node-API from that filename. The archives are unsigned. The Linux build targets modern x86-64 distributions with GTK 3, glibc and Chromium sandbox support.

Desktop uses strong glass and follows the current display's compositor clock. Select the highest supported refresh rate in OS display settings. The app does not switch video modes or change audio sample rates.

## Rebuild on the target OS

Install Node 24, pnpm as pinned in package.json, and stable Rust with Cargo (edition 2024). On Windows use the MSVC Rust toolchain, Visual Studio C++ Build Tools, Windows SDK and run `npx node-gyp install` for WASAPI. Run from the repository root.

```sh
pnpm install --frozen-lockfile
pnpm --dir desktop build:app
pnpm --dir desktop exec electron .
```

Use `pnpm --dir desktop dist` for the upstream installer format. For testing run `pnpm --dir desktop test` and, with FFmpeg on PATH, `node desktop/scripts/test-core.mjs`.

The Rust Node-API module reads media metadata and covers off the main thread. The portable parser handles failures. The renderer and playback services still use the upstream Electron and TypeScript implementation. Windows exclusive playback uses the C++ WASAPI module.

For a configured build provide VITE_PARTY_SERVER_URL and BITCHORD_ADDON_AUTH_URL in app/.env.local before building. Without them Listen Together needs a custom server and add-ons requiring BitChord authentication are unavailable.
