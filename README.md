# AtlasVault

> **Your data. Your machine. Your keys.**

A local-first encrypted knowledge and secrets workspace built with Rust, Tauri, and TypeScript.

AtlasVault lets you securely store and organize notes, API credentials, environment variables, project secrets, recovery codes, and secure snippets — all encrypted locally on your machine with zero network dependency.

---

## Overview

AtlasVault is a desktop application that provides a secure, encrypted vault for storing sensitive information. Unlike cloud-based password managers, AtlasVault keeps all data on your local machine, encrypted with your password using industry-standard cryptography.

### What AtlasVault Protects

- Secrets, API keys, and credentials
- Environment variables and configuration
- Recovery codes and backup keys
- Secure snippets and infrastructure notes
- Project credentials and SSH metadata

### What AtlasVault Does NOT Protect Against

- **Physical access**: If someone has your unlocked device, they can access your vault
- **Malware/keyloggers**: AtlasVault cannot protect against compromised operating systems
- **Zero-knowledge**: AtlasVault is not a zero-knowledge system — your password decrypts data locally
- **Backup security**: Exported backups are encrypted but require secure storage
- **OS-level attacks**: Full-disk encryption (FileVault, BitLocker, LUKS) is recommended as an additional layer

---

## Architecture

```
┌─────────────────────────────────────────────┐
│              Tauri Desktop Shell             │
├──────────────┬──────────────────────────────┤
│   Frontend   │       Rust Backend           │
│  React + TS  │  ┌────────────────────────┐  │
│  Vite + TW   │  │   Crypto Module        │  │
│              │  │   AES-256-GCM          │  │
│  Dashboard   │  │   Argon2id KDF         │  │
│  Vault View  │  │   Secure Nonce Gen     │  │
│  Search      │  └────────────────────────┘  │
│  Settings    │  ┌────────────────────────┐  │
│  Security    │  │   Database Module      │  │
│              │  │   SQLite (local)       │  │
│              │  └────────────────────────┘  │
│              │  ┌────────────────────────┐  │
│              │  │   CLI Interface        │  │
│              │  └────────────────────────┘  │
└──────────────┴──────────────────────────────┘
```

---

## Security Model

### Cryptographic Primitives

| Component | Algorithm | Details |
|-----------|-----------|---------|
| Encryption | AES-256-GCM | Authenticated encryption with 256-bit key |
| Key Derivation | Argon2id | Memory-hard KDF (64MB, 3 iterations, 4 threads) |
| Nonce | 96-bit random | Generated via `OsRng` |
| Key Size | 256 bits | Derived from password + salt |

### Security Properties

- **Authenticated encryption**: AES-GCM provides both confidentiality and integrity
- **Memory-hard KDF**: Argon2id resists GPU/ASIC attacks
- **Random nonces**: Each encryption operation uses a fresh random nonce
- **Zero plaintext storage**: Sensitive fields are never stored unencrypted
- **Auto-lock**: Vault locks after configurable inactivity period
- **Clipboard clearing**: Copied secrets are cleared after a configurable delay

---

## Threat Model

See [docs/threat-model.md](docs/threat-model.md) for the full threat model.

### Key Threat Actors

1. **Local attacker**: Someone with physical access to the device
2. **Malicious software**: Keyloggers or screen capture on the device
3. **Network attacker**: Attempting to intercept data (not applicable — no network)

### Trust Boundaries

- Application processes (Rust backend + WebView)
- Operating system
- File system permissions
- User's master password

---

## Cryptographic Design

See [docs/cryptography.md](docs/cryptography.md) for detailed cryptographic documentation.

### Argon2id Parameters

| Parameter | Value | Purpose |
|-----------|-------|---------|
| Memory (m) | 65536 KB (64 MB) | Memory cost |
| Iterations (t) | 3 | Time cost |
| Parallelism (p) | 4 | Thread count |
| Output | 32 bytes | 256-bit key |

### Encrypted Payload Format

```
[salt: 32 bytes] [nonce: 12 bytes] [ciphertext + GCM tag: variable]
```

All values are base64-encoded in JSON storage.

---

## Quick Start

### Prerequisites

- **Rust** >= 1.70
- **Node.js** >= 18
- **npm** or **pnpm**

### Install Dependencies

```bash
# Frontend
npm install

# Backend (Rust)
cd src-tauri && cargo build
```

### Run in Development

```bash
# Frontend only (browser)
npm run dev

# Desktop app (requires Tauri CLI)
npm run tauri dev
```

---

## Desktop Build

### macOS

```bash
npm run tauri build
# Output: src-tauri/target/release/bundle/macos/
```

### Windows

```bash
npm run tauri build
# Output: src-tauri/target/release/bundle/msi/
```

### Linux

```bash
npm run tauri build
# Output: src-tauri/target/release/bundle/deb/
```

### Platform Requirements

- **macOS**: Xcode Command Line Tools
- **Windows**: Microsoft Visual C++ Build Tools, WebView2
- **Linux**: webkit2gtk-4.0, libappindicator, librsvg2

---

## Development

### Project Structure

```
AtlasVault/
├── src-tauri/          # Rust backend
│   ├── src/
│   │   ├── main.rs     # Entry point
│   │   ├── lib.rs      # Library exports
│   │   ├── crypto.rs   # Encryption/decryption
│   │   ├── db.rs       # SQLite database
│   │   ├── vault.rs    # Vault model
│   │   └── cli.rs      # CLI interface
│   └── tests/          # Rust integration tests
├── src/                # React frontend
│   ├── App.tsx         # Root component
│   ├── pages/          # Page components
│   ├── types/          # TypeScript types
│   └── index.css       # Global styles
├── tests/              # Frontend tests
├── docs/               # Documentation
└── package.json
```

### Frontend Commands

```bash
npm run dev          # Start dev server
npm run build        # Build for production
npm run typecheck    # Type checking
npm test             # Run tests
npm run test:watch   # Run tests in watch mode
```

### Rust Commands

```bash
cd src-tauri
cargo build          # Build
cargo test           # Run tests
cargo check          # Type check
```

---

## Vault Format

See [docs/vault-format.md](docs/vault-format.md) for the complete vault format specification.

### Item Structure

```json
{
  "id": "uuid",
  "title": "Item Name",
  "item_type": "secret",
  "tags": ["production", "aws"],
  "created_at": "2024-01-22T10:00:00Z",
  "updated_at": "2024-01-22T10:00:00Z",
  "encrypted_payload": {
    "salt": "base64...",
    "nonce": "base64...",
    "ciphertext": "base64...",
    "algorithm": "AES-256-GCM",
    "kdf": "Argon2id",
    "kdf_params": { "m_cost": 65536, "t_cost": 3, "p_cost": 4 }
  }
}
```

### Item Types

| Type | Description |
|------|-------------|
| `note` | General encrypted notes |
| `secret` | API keys, tokens, passwords |
| `environment_variable` | Env var key-value pairs |
| `recovery_code` | Account recovery codes |
| `project_credential` | SSH keys, project-specific creds |
| `secure_snippet` | Code snippets with secrets |

---

## Backup / Restore

See [docs/backup.md](docs/backup.md) for backup documentation.

### Export

```bash
atlasvault export --output backup.atlasvault
```

The backup is encrypted with your vault password. The `.atlasvault` file format is a JSON-encrypted payload.

### Import

```bash
atlasvault import --backup backup.atlasvault
```

Requires the original vault password.

### Security Notes

- Backups are encrypted with the same encryption as vault items
- Never share backup files without the password
- Store backups in a secure location
- Test restore procedures periodically

---

## CLI

```bash
atlasvault --help
atlasvault --version
```

### Commands

| Command | Description |
|---------|-------------|
| `atlasvault init` | Create a new vault |
| `atlasvault lock` | Lock the vault |
| `atlasvault status` | Show vault status |
| `atlasvault list` | List items (titles only) |
| `atlasvault add-note` | Add a new note |
| `atlasvault export` | Export encrypted backup |
| `atlasvault import` | Import encrypted backup |

**Note**: The CLI never prints secret values — only titles and metadata.

---

## Configuration

### Auto-lock Duration

Configurable in Settings: 5, 10, 15, 30, or 60 minutes.

### Clipboard Clear Duration

Configurable in Settings: 10, 30, 60, or 120 seconds.

### Database Location

Default: `~/.atlasvault/vault.db`

### KDF Parameters (Advanced)

Default parameters are tuned for desktop use. Modifying these requires code changes:

- Memory: 64 MB
- Iterations: 3
- Parallelism: 4

---

## Testing

### Run All Tests

```bash
# Frontend tests
npm test

# Rust tests
cd src-tauri && cargo test
```

### Test Categories

#### Rust Tests
- Encryption/decryption roundtrips
- Key derivation consistency
- Tamper detection (modified ciphertext, salt, nonce)
- Vault creation and item management
- Database CRUD operations
- Serialization roundtrips

#### Frontend Tests
- Vault state management
- Search functionality
- Lock/unlock transitions
- Password validation
- Security settings

#### Security Tests
- Wrong password rejection
- Modified ciphertext rejection
- Tampered nonce rejection
- Invalid backup detection
- Lock state enforcement

---

## Troubleshooting

### Build Fails

Ensure you have the required system dependencies:

```bash
# macOS
xcode-select --install

# Ubuntu/Debian
sudo apt install libwebkit2gtk-4.0-dev libappindicator3-dev librsvg2-dev

# Windows
# Install Visual Studio Build Tools and WebView2
```

### Tests Fail

```bash
# Clean and rebuild
cd src-tauri && cargo clean && cargo test
npm install && npm test
```

### Database Issues

Delete the database to start fresh:

```bash
rm ~/.atlasvault/vault.db
```

**Warning**: This permanently deletes all vault data.

---

## Security

### Reporting Vulnerabilities

If you discover a security vulnerability, please report it responsibly. Do not open public issues for security vulnerabilities.

### Security Architecture

- All encryption uses well-audited crates (`aes-gcm`, `argon2`)
- No custom cryptographic primitives
- No network communication
- No telemetry or analytics
- No credential extraction or exfiltration
- Memory-sensitive data is zeroized where possible

### Recommended Additional Protections

1. **Full-disk encryption**: FileVault (macOS), BitLocker (Windows), LUKS (Linux)
2. **Strong master password**: Use a unique, high-entropy password
3. **Regular backups**: Export and store encrypted backups securely
4. **OS updates**: Keep your operating system patched
5. **Antivirus**: Use reputable security software

---

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for contribution guidelines.

### Development Setup

1. Clone the repository
2. Install dependencies: `npm install`
3. Run tests: `npm test && cd src-tauri && cargo test`
4. Start development: `npm run tauri dev`

---

## Roadmap

- [ ] TOTP/2FA vault entries
- [ ] File attachment encryption
- [ ] Vault sharing (encrypted peer-to-peer)
- [ ] Hardware key support (YubiKey)
- [ ] Plugin system
- [ ] Mobile companion app
- [ ] Import from other password managers
- [ ] Custom fields for vault items

---

## License

MIT License

---

## Disclaimer

AtlasVault is provided as-is without any guarantees. While we implement industry-standard cryptography, no software can guarantee absolute security. Users are responsible for their own security practices, including:

- Choosing a strong master password
- Securing their operating system
- Maintaining backups
- Understanding the security model and limitations

**AtlasVault is not a zero-knowledge system.** Your password decrypts data locally. The application has access to decrypted data while the vault is unlocked.
