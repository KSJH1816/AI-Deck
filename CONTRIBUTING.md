# Contributing to AI Deck

Contributions, bug reports, and new AI quota providers are welcome!

## Repository Layout

- `server.js` — Local HTTP PC server (`127.0.0.1:43820`), LAN HTTPS phone server (`43821`), pairing, and API routes
- `usage.js` — Multi-provider AI quota orchestrator, account caching, and configurable refresh interval
- `providers/` — Modular AI quota providers:
  - `providers/codex.js` — OpenAI Codex CLI (`CODEX_HOME` multi-account + `PATH` auto-discovery)
  - `providers/antigravity.js` — Google Antigravity CLI (`agy usage --json` + plan tier + snapshot cache)
  - `providers/claude-code.js` — Claude Code `rate_limits` snapshot reader (paired with `claude-statusline.js`)
- `sysmon.js` — Real-time CPU, NVIDIA GPU (`nvidia-smi`), Windows GPU fallback, RAM, disk, and temperature collector
- `shortcuts.js` — 9-page × 6-slot built-in shortcut catalog + validated custom shortcuts
- `DeckAction.cs` — Native Windows C# helper (desktop lock check, Core Audio mic mute, DPAPI, hardware sensors, allowlisted app/URL launcher)
- `TrayHost.cs` — Native Windows system tray host (`AI-Deck-Tray.exe`)
- `index.html`, `ui.js`, `ui.css` — Zero-framework responsive PWA frontend (EN/KO i18n, 5 themes, Fold/Tablet/Phone layouts)
- `test.js`, `smoke.js` — Unit tests (`node --test`) and Playwright E2E pairing/restart test

## Adding a New AI Provider

1. Create `providers/<name>.js` with a pure parser function (easy to unit test) and a non-blocking reader.
2. Wire the provider into `usage.js` and ensure emails/sensitive fields are masked when `local === false`.
3. Add unit tests to `test.js` covering normal responses, missing fields, and phone masking.

## Running Tests Locally

```powershell
# Unit tests
npm test

# Recompile native C# helpers (Windows .NET Framework 4.x built-in csc.exe)
& "$env:windir\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /platform:x64 /reference:System.Security.dll /reference:System.Management.dll /reference:System.Drawing.dll /reference:System.Windows.Forms.dll DeckAction.cs
& "$env:windir\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /target:winexe /platform:x64 /reference:System.Windows.Forms.dll /reference:System.Drawing.dll /out:AI-Deck-Tray.exe TrayHost.cs

# End-to-end pairing & auto-reconnect test (requires Edge + devDependencies)
npm run smoke
```
