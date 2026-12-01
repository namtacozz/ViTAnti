# Security & Privacy Policy

## Supported Versions

| Version | Platform | Status |
| :--- | :--- | :--- |
| `0.35.x` | Windows (`x64`) | Supported |

## Privacy & Local Data Access

ViTAnti is a local-first desktop quota viewer for Antigravity accounts:

- **Zero Telemetry**: Sentry, Microsoft Clarity, and OpenTelemetry have been completely removed. ViTAnti does not collect analytics, crash telemetry, or usage tracking.
- **Credential Storage**: OAuth tokens are encrypted at rest using the operating system credential store (`keytar` / Electron `safeStorage`).
- **Antigravity State Access**: ViTAnti reads Antigravity's local `app_storage.json` to detect the active account. It only writes to local client storage when the user explicitly initiates an account switch.
- **No Binary Modification & No Proxy**: ViTAnti does not patch third-party executables and does not ship or run any API proxy gateway.
- **Network Endpoints**: ViTAnti only communicates with official Google OAuth / quota endpoints and `github.com/namtacozz/ViTAnti` for update checks.

## Verifying Official Releases

All official Windows releases are built directly from this repository on GitHub Actions with SLSA build provenance attestation and SHA-256 checksums (`SHA256SUMS.txt`):

```powershell
# Verify SHA-256 checksum
Get-FileHash .\ViTAnti-Setup-0.35.0-win32-x64.exe -Algorithm SHA256

# Verify cryptographic build provenance (requires GitHub CLI)
gh attestation verify .\ViTAnti-Setup-0.35.0-win32-x64.exe -R namtacozz/ViTAnti
```
