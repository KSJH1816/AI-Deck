# AI Deck

**Local AI quota monitor, real-time PC hardware & temperature monitor, and one-tap Stream Deck-style shortcut controller** — built for docked phones, foldables (Z Fold cover & unfolded), tablets, and desktop browsers over your private LAN.

[한국어 상세 가이드 (Korean Docs)](docx/README.md) · [Feature Roadmap](docx/FEATURES.md) · [Security Model](SECURITY.md) · [Contributing](CONTRIBUTING.md)

---

## Screenshots

| Desktop — PC Resources + AI (`1280×800`) | Phone Landscape — Shortcuts + AI (`844×390`) |
|---|---|
| ![Desktop PC and AI](docs/images/desktop-pc-ai.png) | ![Phone Landscape](docs/images/phone-landscape.png) |

| Galaxy Z Fold Unfolded (`717×841`) | Tablet Portrait — PC + AI (`768×1024`) |
|---|---|
| ![Fold Unfolded](docs/images/fold-unfolded.png) | ![Tablet PC and AI](docs/images/tablet-pc-ai.png) |

---

## Highlights

- **Pick Any 2 of 3 Panels (`Display → Screen Layout`)**: Strictly displays 2 panels (`PC Resources · Temp`, `AI Quotas`, `Shortcuts`) tailored for compact docked screens, with 1-tap combo switching and `↕` top/bottom order swap.
- **Multi-Account & All-Platform AI Quota Tracking**:
  - **OpenAI Codex**: Auto-discovers `codex` on `PATH` and supports **multiple accounts simultaneously** via isolated `CODEX_HOME` profiles (browser login directly from PC UI, keeping your main CLI login untouched).
  - **Google Antigravity (`agy`)**: Tracks `Gemini` and `Claude + GPT` model groups, plan tiers, and persists **per-account snapshot caches** so you can switch between accounts on the dashboard.
  - **11 AI Platforms with Free vs. Paid Tier Policy**: Supports Codex, Antigravity (Gemini / Claude + GPT), Claude / Claude Code (`claude-statusline.js` hook), GitHub Copilot (`gh` CLI auto-sync), Cursor (local SQLite plan auto-detection), Gemini CLI, ChatGPT, Perplexity, Windsurf, and Grok. Paid accounts display remaining quotas (when available); free accounts clearly display `Free / Quota N/A` without misleading bars.
  - **Configurable AI Resource Refresh Interval**: Choose `30s`, `1m`, `3m`, `5m` (default), `10m`, or `30m` from PC or phone (`settings.json`).
- **Real-Time PC Resources & Temperatures**:
  - Live **CPU** load/threads/clock + temperature (auto-detects **LibreHardwareMonitor**, **OpenHardwareMonitor**, or Windows ThermalZone).
  - Live **GPU** load, temperature (`°C`), VRAM, power (`W`), and fan (`%`) via `nvidia-smi`, with automatic Windows WMI/PerfCounter fallback for **AMD / Intel GPUs**.
  - Live **RAM** usage/free GB and **system disk** capacity.
- **Stream Deck Studio & 132+ Developer + Everyday Shortcuts**:
  - **132 built-in allowlisted actions** with real extracted Windows `.exe` icons & full-color brand SVGs covering **developer tools** (VS Code, Cursor, Visual Studio, JetBrains, Android Studio, Docker, Figma, Postman, Blender, Unreal, OBS, GitLab, Vercel, Cloudflare, Supabase, Firebase, AWS, Linear, Hugging Face, Localhost, built-in dev hotkeys) and **everyday personal apps** (Chrome, Edge, Whale, Brave, Steam, Battle.net, Riot, Xbox, Netflix, YouTube Music, Chzzk, Twitch, Disney+, Melon, Spotify, Instagram, X, Reddit, Threads, Coupang, Word/Excel/PowerPoint/HWP, Google Docs/Sheets, Obsidian, Canva, Photoshop, Premiere Pro, Telegram, PC Lock, Clock/Timer, Recycle Bin) + **PC Core Audio live microphone mute toggle**.
  - **Stream Deck Custom Button Studio**: Create & edit up to 60 custom buttons across **5 action types** — `Web URL`, `Local App / Folder`, `Custom Hotkey` (with live keyboard shortcut recorder; blocks `Ctrl+Alt+Del`), `Text / Snippet Auto-Paste` (clipboard copy + optional `Ctrl+V`), and `Multi-Action` (2–6 sequential actions in one tap).
  - **Custom Icon Studio & Keycap Colors**: Upload any image (`PNG/JPG/WebP/SVG` auto-resized to `128×128` PNG), set an emoji/text badge (`🚀`, `F5`), or pick from 14 icon tiles + **8 hardware-style keycap colors**.
  - **Dynamic Pages (1–16 pages)**: Add, rename, and delete pages directly from PC; swipe left/right across buttons on touch devices to switch pages.
- **Universal Form-Factor & Docked Mode Support**:
  - Tested across **Fold cover** (`280×653` / `653×280`), **Fold unfolded** (`717×841` / `841×717`), **Tablets** (`768×1024` / `1024×768`), **Phones** (`390×844` / `844×390`), and **Desktops**.
  - **5 Themes** (`Graphite Deck`, `Premium Minimal`, `Industrial Tech`, `Futuristic HUD`, `Nothing OS`), **PWA** installable (`manifest.json`), **Screen Wake Lock** (`Keep Screen On`), **OLED Night Dim**, and **English / Korean i18n**.
- **Windows System Tray & Local LAN Security**:
  - Runs cleanly in the Windows notification tray (`AI-Deck-Tray.exe`) with **Open**, **Restart Server**, **Start with Windows**, and **Exit**.
  - Zero cloud relay. One-time 2-minute QR pairing over self-signed LAN HTTPS, DPAPI-encrypted persistent device registration, desktop-lock execution guard, and masked emails on phones.

---

## Quick Start (Windows)

### Requirements
- **Windows 10 / 11 (x64)** (uses built-in `.NET Framework 4.x` `csc.exe` — no .NET SDK required)
- **Node.js 22+**
- Optional AI CLIs signed in on your PC:
  - OpenAI Codex CLI (`@openai/codex`)
  - Google Antigravity CLI (`agy`)
  - Claude Code (optional `statusLine` hook — see below)
- Optional CPU temperature on AMD/Intel desktops without Windows ACPI thermal zones: run [LibreHardwareMonitor](https://github.com/LibreHardwareMonitor/LibreHardwareMonitor)

### Run
1. Clone the repository and install dependencies:
   ```powershell
   git clone https://github.com/<your-username>/ai-deck.git
   cd ai-deck
   npm ci --omit=dev
   ```
2. Double-click **`AI-Deck.cmd`** (compiles `DeckAction.exe` and `AI-Deck-Tray.exe` automatically, starts in the Windows system tray, and opens `http://127.0.0.1:43820`).
   - Need console logs for debugging? Run `AI-Deck.cmd --console` or `npm run open`.
3. Pair your phone/tablet:
   - Click **Phone** in the PC header → pick your LAN IP → generate a 2-minute QR code → scan with your phone camera.

### Optional: Connect Claude Code Live Quotas
Add `claude-statusline.js` to `~/.claude/settings.json` (set `AI_DECK_CHAIN_STATUSLINE` if you want to keep an existing status-line command):

```json
{
  "statusLine": {
    "type": "command",
    "command": "node \"C:/path/to/ai-deck/claude-statusline.js\""
  }
}
```

---

## Testing

```powershell
# Unit tests (parsers, multi-account cache, masking, refresh intervals, custom shortcut validation)
npm test

# End-to-end pairing, auto-reconnect, and revocation test (Edge via Playwright)
npm run smoke
```

---

## License

[MIT](LICENSE)
