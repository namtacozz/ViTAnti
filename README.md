<div align="center">
  <img src="images/icon.png" alt="ViTAnti Logo" width="96" height="96" />
  <h1>ViTAnti</h1>
  <p><strong>Compact desktop quota manager for Antigravity accounts</strong></p>
  <p>
    Built with Electron, React, TypeScript &amp; Tailwind CSS in a warm <em>Cozy Monoline Doodle</em> theme.<br />
    Maintained by <a href="https://github.com/namtacozz">@namtacozz</a>
  </p>
</div>

---

## Features

- **Focused Account Overview**: Clean 2-column (or 3–4 column when maximized) card layout showing only what matters: avatar, name, tier badge, email, and **5h / Weekly** quota bars for **Gemini** and **Claude & GPT** models.
- **Smart Sort & Single Recommendation**: Automatically ranks accounts by highest **5h quota** (then **Weekly quota**, then list order) and highlights the single best **Recommend Next** account.
- **Active Account Low-Quota Popup (`< 5%`)**: Optional toolbar toggle that watches the active account and pins a cozy bottom-right popup with the next recommended account when remaining 5h quota drops below 5% (stays visible until clicked).
- **Cozy System Tray Menu**: Frameless rounded window (`740×540` compact default, expandable to fullscreen) with quick minimize to taskbar, hide-to-tray (`X`), and a cozy tray popup showing the active account's Gemini quota plus one-click Open, Refresh, and Quit actions.
- **Bilingual & Theme Support**: English and Vietnamese UI, with Light (*Milk Cream*) and Dark (*Cocoa Night*) modes.
- **Portable Windows Build**: Runs directly via `vitanti.exe` without an installer.

---

## Download & Run (Windows)

Go to the [**Releases**](https://github.com/namtacozz/ViTAnti/releases) page and choose either:

- **Installer (Recommended):** Download **`ViTAnti-Setup-0.34.0-win32-x64.exe`**, run the setup wizard, choose your installation folder, and launch from the Desktop or Start Menu shortcut.
- **Portable:** Download **`ViTAnti-win32-x64.zip`**, extract it to any folder (keeping `vitanti.exe` together with `resources/` and the `.dll` files), and double-click **`vitanti.exe`**.

---

## Development

**Prerequisites:** Node.js 24+ and `pnpm` (`10.34.6`).

```bash
# Install dependencies
pnpm install

# Run in development mode
pnpm start

# Type-check
pnpm run type-check

# Package portable Windows executable (output: out/ViTAnti-win32-x64/vitanti.exe)
pnpm run package

# Build Windows NSIS installer (output: out/make/nsis/x64/ViTAnti-Setup-0.34.0-win32-x64.exe)
pnpm run make:nsis
```

---

## License

[CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/)
