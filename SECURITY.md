# Security Policy

## Local-Only Design

AI Deck is designed strictly for **trusted private local networks (LAN / home Wi-Fi)**. It does not use any cloud relay, external telemetry, or remote internet exposure.

- **PC management UI (`127.0.0.1:43820`)**: Bound exclusively to localhost. Account registration, custom shortcuts, key layout editing, QR generation, and device revocation are restricted to `local` requests only (`403 Forbidden` from paired phones).
- **Phone endpoint (`<private-ip>:43821`)**: Opens only after generating a QR code and uses a locally generated self-signed HTTPS certificate (`selfsigned`), one-time 2-minute pairing ticket, and a `__Host-deck` cookie (`Secure; HttpOnly; SameSite=Strict`).
- **Windows DPAPI persistence**: Paired device credentials (certificate, private key, session hash, LAN IP) are encrypted using `ProtectedData` (`DataProtectionScope.CurrentUser`) in `%LOCALAPPDATA%\AI-Deck\phone.dat`.
- **No credential exfiltration**: AI CLI tokens, API keys, and local filesystem paths for custom shortcuts are never transmitted to mobile clients. Account emails are masked on phones (`exam•••42@example.com`), and Antigravity account IDs use truncated SHA-256 hashes.
- **Allowlisted PC control**: Mobile clients can only trigger actions currently placed on one of the configured shortcut pages (plus the header microphone mute button). Execution is blocked while the Windows desktop is locked (`OpenInputDesktop` check), deduplicated by UUID, and throttled. Custom hotkeys are restricted to an allowlisted virtual-key set (blocking `Ctrl+Alt+Del`), uploaded custom icons are validated against PNG magic bytes (`<=100KB`), and `/app-icon/*` on the LAN port requires a valid `__Host-deck` session cookie with `Cache-Control: private` and sandboxed CSP.

## Important Caveats

1. **Self-signed HTTPS**: Browsers display a certificate warning on first pairing because web apps cannot automatically pin self-signed certificates. Do not bypass warnings on untrusted or public networks, and never install the self-signed certificate into your device's global trust store.
2. **Additional Codex profiles (`CODEX_HOME`)**: Secondary Codex accounts use `cli_auth_credentials_store = "file"`, which stores OpenAI CLI tokens in `%LOCALAPPDATA%\AI-Deck\codex-profiles\<id>\auth.json` under your Windows user profile. Protect access to your Windows account accordingly.
3. **Custom text snippets**: Custom shortcuts (`%LOCALAPPDATA%\AI-Deck\custom-shortcuts.json`) are stored as plain JSON under your Windows user profile. Do not store passwords, private keys, or API tokens in `Text Paste` shortcuts.
4. **Revoking a lost phone**: Use **Phone → Delete pairing & block access** from the PC dashboard to immediately delete `phone.dat` and close port `43821`.

## Reporting a Vulnerability

If you find a security issue (e.g., command injection, authentication bypass, credential leak, or path traversal), please open a private security advisory on GitHub rather than a public issue, with reproduction steps and affected files.
