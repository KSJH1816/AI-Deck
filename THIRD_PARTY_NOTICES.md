# Third-Party Notices & Licenses

AI Deck is licensed under the [MIT License](LICENSE).

## Runtime Dependencies

All production dependencies included in AI Deck use permissive open-source licenses compatible with MIT (no GPL/AGPL copyleft dependencies):

| Package | License | Purpose |
|---|---|---|
| [`lucide-static`](https://github.com/lucide-icons/lucide) | ISC | UI vector icons |
| [`qrcode`](https://github.com/soldair/node-qrcode) | MIT | Local pairing QR code generation |
| [`selfsigned`](https://github.com/jfromaniello/selfsigned) | MIT | Local self-signed LAN HTTPS certificate generation |
| [`node-pty`](https://github.com/microsoft/node-pty) *(optional)* | MIT | Optional PTY helper for CLI plan tier detection |

Transitive production dependencies are licensed under MIT, ISC, BSD-3-Clause, 0BSD, and Apache-2.0. Full per-package license texts remain in `node_modules/<package>/` when installed or packaged.

## Bundled Node.js Runtime (Standalone Builds Only)

Standalone Windows ZIP releases built with `scripts/build-release.ps1 -BundleNode` bundle the official [Node.js](https://nodejs.org/) runtime (`runtime\node.exe`), which is distributed under the MIT License (with bundled components under MIT, BSD, Apache-2.0, ISC, and OpenSSL licenses — see [Node.js LICENSE](https://github.com/nodejs/node/blob/main/LICENSE)).

## Trademarks & Icons

- AI Deck is an independent open-source project and is **not affiliated with, endorsed by, or sponsored by** Corsair/Elgato (Stream Deck®), Microsoft (Windows®, Visual Studio, GitHub, Copilot), OpenAI (ChatGPT, Codex), Google (Gemini, Antigravity), Anthropic (Claude), Valve (Steam), or any other third-party brand mentioned.
- All product names, logos, and trademarks are the property of their respective owners and are used solely to identify user-configured shortcuts and locally installed tools (nominative reference).
- Native Windows application icons (`.exe` icons) are extracted locally at runtime on the user's own PC into `%LOCALAPPDATA%\AI-Deck\icons\` and are **never redistributed** in this repository or release packages.
