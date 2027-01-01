# AI Deck

[![Downloads](https://img.shields.io/github/downloads/KSJH1816/AI-Deck/total?style=for-the-badge&logo=github&label=Downloads&color=22c55e)](https://github.com/KSJH1816/AI-Deck/releases)
[![Latest Release](https://img.shields.io/github/v/release/KSJH1816/AI-Deck?style=for-the-badge&label=Release&color=3b82f6)](https://github.com/KSJH1816/AI-Deck/releases/latest)
[![CI](https://img.shields.io/github/actions/workflow/status/KSJH1816/AI-Deck/ci.yml?style=for-the-badge&label=CI)](https://github.com/KSJH1816/AI-Deck/actions)
[![License: MIT](https://img.shields.io/github/license/KSJH1816/AI-Deck?style=for-the-badge&color=a855f7)](LICENSE)

**Local AI quota monitor, real-time PC hardware & temperature monitor, and one-tap Stream Deck-style shortcut controller** — built for docked phones, foldables (Z Fold cover & unfolded), tablets, and desktop browsers over your private LAN.

[Download Windows Installer (.exe) / Portable (.zip)](https://github.com/KSJH1816/AI-Deck/releases/latest) · [한국어 상세 가이드 (Korean Docs)](docx/README.md) · [Feature Roadmap](docx/FEATURES.md) · [Security Model](SECURITY.md) · [Contributing](CONTRIBUTING.md)

---

## Download vs. Open-Source

| Option | Best For | How to Start |
|---|---|---|
| **[Windows Installer (`AI-Deck-Setup-x64.exe`)](https://github.com/KSJH1816/AI-Deck/releases/latest)** | General users (No Node.js needed) | Download `.exe` → Install → Runs in Windows Tray |
| **[Standalone Portable (`win-x64-standalone.zip`)](https://github.com/KSJH1816/AI-Deck/releases/latest)** | No-install / Portable users | Extract ZIP → Double-click `AI-Deck-Tray.exe` |
| **Open-Source (`git clone`)** | Developers / Customizers | Clone repo → `npm ci --omit=dev` → `AI-Deck.cmd` |

---

## Screenshots

| 15-Slot Stream Deck + AI Banner & Now Playing (`1280×800`) | PC Resources, Temp & AI Sparklines (`1280×800`) |
|---|---|
| ![Stream Deck 15-Slot](docs/images/desktop-streamdeck-15.png) | ![Desktop PC and AI](docs/images/desktop-pc-ai.png) |

| Per-App Core Audio Mixer (`1280×800`) | Phone Landscape — Custom Keycaps + AI (`844×390`) |
|---|---|
| ![Per-App Audio Mixer](docs/images/audio-mixer.png) | ![Phone Landscape](docs/images/phone-landscape.png) |

| Galaxy Z Fold Unfolded — 15-Slot Deck (`717×841`) | Tablet Portrait — PC + AI (`768×1024`) |
|---|---|
| ![Fold Unfolded](docs/images/fold-unfolded.png) | ![Tablet PC and AI](docs/images/tablet-pc-ai.png) |

---

## Highlights

- **Pick Any 2 of 3 Panels (`Display → Screen Layout`)**: Strictly displays 2 panels (`PC Resources · Temp`, `AI Quotas`, `Shortcuts`) tailored for compact docked screens, with 1-tap combo switching and `↕` top/bottom order swap.
- **Multi-Account & All-Platform AI Quota Tracking + Analytics**:
  - **OpenAI Codex**: Auto-discovers `codex` on `PATH` and supports **multiple accounts simultaneously** via isolated `CODEX_HOME` profiles (browser login directly from PC UI, keeping your main CLI login untouched).
  - **Google Antigravity (`agy`)**: Tracks `Gemini` and `Claude + GPT` model groups, plan tiers, and persists **per-account snapshot caches** so you can switch between accounts on the dashboard.
  - **11 AI Platforms with Free vs. Paid Tier Policy**: Supports Codex, Antigravity (Gemini / Claude + GPT), Claude / Claude Code (`claude-statusline.js` hook), GitHub Copilot (`gh` CLI auto-sync), Cursor (local SQLite plan auto-detection), Gemini CLI, ChatGPT, Perplexity, Windsurf, and Grok. Paid accounts display remaining quotas (when available); free accounts clearly display `Free / Quota N/A` without misleading bars.
  - **Quota History Sparklines, Burn-Rate ETA & Agent Hook Alerts**: Persists 7-day usage history (`usage-history.json`), draws inline trend sparklines, estimates time-to-depletion at current pace, alerts at configurable low-quota thresholds (`20%` / `10%`), and receives real-time Claude Code / AI agent notifications (`claude-notify.js`) with 1-tap **Focus PC Window**.
  - **Configurable AI Resource Refresh Interval**: Choose `30s`, `1m`, `3m`, `5m` (default), `10m`, or `30m` from PC or phone (`settings.json`).
- **Real-Time PC Resources, Temperatures, Network & Top Processes**:
  - Live **CPU** load/threads/clock + temperature (auto-detects **LibreHardwareMonitor**, **OpenHardwareMonitor**, or Windows ThermalZone) + inline **history sparklines** & **overheat warning** (`CPU ≥ 85°C` / `GPU ≥ 80°C`).
  - Live **GPU** load, temperature (`°C`), VRAM, power (`W`), and fan (`%`) via `nvidia-smi`, with automatic Windows WMI/PerfCounter fallback for **AMD / Intel GPUs**.
  - Live **RAM**, **system disk**, **network throughput (`↓/↑ Mbps`)**, and click-to-view **Top 6 Memory Processes** (read-only).
- **Smart Stream Deck Studio & 133+ Developer + Everyday Shortcuts**:
  - **133 built-in allowlisted actions** with real extracted Windows `.exe` icons & full-color brand SVGs covering developer tools, everyday personal apps, OTT/music, gaming, office, Windows controls, **PC Core Audio live microphone mute**, and **server-synced Pomodoro Countdown Timer**.
  - **Flexible Grids (`6 / 8 / 12 / 15` slots — up to Stream Deck MK.2 `5×3`)** + **Drag-and-Drop slot reordering** + **1-click Preset Profile Packs** (`Dev Fullstack`, `Creator / Stream`, `Daily / Entertainment`).
  - **Active Window Auto-Switch**: Automatically switches your phone/tablet deck page when you focus VS Code, Unity, OBS, Discord, Steam, etc. (configurable per page + 1-tap manual lock).
  - **Live Now Playing Bar & Core Audio Per-App Volume Mixer**: Displays currently playing media (Spotify, YouTube, YouTube Music, Twitch, Chzzk, Melon, VLC) with quick transport controls, plus a live **Master + Per-App Volume Mixer** (`Discord`, `Chrome`, `Steam`, etc.) right from PC or phone.
  - **Stream Deck Custom Button Studio**: Create & edit up to 60 custom buttons across **5 action types** (`Web URL`, `App / Folder`, live-recorded `Hotkey`, `Text / Snippet Auto-Paste`, and 2–6 step `Multi-Action`), with **custom image upload (`128×128` PNG)**, emoji/text badge, 14 icons, **8 keycap colors**, and **1–16 dynamic pages**.
- **Real-Time SSE, Multi-Device Pairing, Clipboard Sync & OLED Docked Mode**:
  - **Real-Time Server-Sent Events (`/events`)** push updates instantly (`<100ms`) across PC and mobile with automatic fallback.
  - **Multi-Device Pairing (up to 6 phones/tablets)**: Named devices, per-device **Control vs. Read-Only** permission toggle, individual revocation, DPAPI-encrypted persistence (`phone.dat`), authenticated `/app-icon/*`, and optional **PC ↔ Phone Clipboard Share**.
  - **Universal Form-Factor & Docked Mode**: Tested across **Fold cover**, **Fold unfolded**, **Tablets**, **Phones**, and **Desktops** with **5 Themes**, **PWA**, **Screen Wake Lock**, **OLED Night Dim + Burn-in Pixel Shift**, **Idle Clock Screensaver**, **Battery status**, **Haptic Vibration**, and **Backup / Restore (`.aideck.json`)** with security preview.
  - **Standalone Windows Release Packaging**: Includes `scripts/build-release.ps1` (bundles portable `runtime\node.exe`), `installer/ai-deck.iss` (Inno Setup), and `.github/workflows/release.yml` for GitHub Releases.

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
   git clone https://github.com/KSJH1816/AI-Deck.git
   cd AI-Deck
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

## License & Trademarks

- Licensed under the [MIT License](LICENSE). See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for open-source dependency and bundled runtime notices.
- **Unsigned Open-Source Builds**: Pre-built Windows binaries in GitHub Releases are not EV code-signed, so Windows SmartScreen may show a one-time warning (`More info → Run anyway`). You can always inspect the source and compile locally with `AI-Deck.cmd`.
- **Trademarks**: AI Deck is an independent open-source project and is not affiliated with or endorsed by Corsair/Elgato (Stream Deck®), Microsoft, OpenAI, Google, Anthropic, or any other third-party service. All product names, logos, and trademarks belong to their respective owners and are used strictly for shortcut identification.
