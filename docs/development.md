# AtlasVault Development Guide

## Prerequisites

### Required

- **Rust** >= 1.70 (via rustup)
- **Node.js** >= 18
- **npm** >= 9

### Platform-Specific

#### macOS

```bash
xcode-select --install
```

#### Ubuntu/Debian

```bash
sudo apt update
sudo apt install -y \
  libwebkit2gtk-4.0-dev \
  libappindicator3-dev \
  librsvg2-dev \
  patchelf \
  libssl-dev \
  pkg-config
```

#### Windows

- Install [Visual Studio Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/)
- Install [WebView2](https://developer.microsoft.com/en-us/microsoft-edge/webview2/)

## Setup

```bash
# Clone repository
git clone <repository-url>
cd AtlasVault

# Install frontend dependencies
npm install

# Build Rust backend
cd src-tauri
cargo build
cd ..
```

## Development Commands

### Frontend

```bash
npm run dev          # Start Vite dev server (http://localhost:5173)
npm run build        # Production build
npm run typecheck    # TypeScript type checking
npm test             # Run Vitest tests
npm run test:watch   # Run tests in watch mode
```

### Rust Backend

```bash
cd src-tauri
cargo build          # Build
cargo test           # Run tests
cargo check          # Type checking
cargo clippy         # Linting
```

### Desktop App

```bash
npm run tauri dev    # Run desktop app in dev mode
npm run tauri build  # Build desktop app for production
```

## Project Structure

```
AtlasVault/
├── src-tauri/                    # Rust backend
│   ├── Cargo.toml               # Rust dependencies
│   ├── build.rs                 # Tauri build script
│   ├── tauri.conf.json          # Tauri configuration
│   └── src/
│       ├── main.rs              # Entry point (Tauri + CLI)
│       ├── lib.rs               # Library exports for testing
│       ├── crypto.rs            # Encryption/decryption
│       ├── db.rs                # SQLite database operations
│       ├── vault.rs             # Vault domain model
│       └── cli.rs               # CLI interface
├── src/                          # React frontend
│   ├── main.tsx                 # React entry point
│   ├── App.tsx                  # Root component with routing
│   ├── index.css                # Global styles (Tailwind)
│   ├── types/
│   │   └── vault.ts             # TypeScript type definitions
│   └── pages/
│       ├── LoginScreen.tsx      # Vault unlock screen
│       ├── Dashboard.tsx        # Main dashboard
│       ├── VaultView.tsx        # Item management
│       ├── SearchView.tsx       # Search interface
│       ├── CollectionsView.tsx  # Collection management
│       ├── SecretsView.tsx      # Secrets-only view
│       ├── EnvironmentView.tsx  # Environment variables
│       ├── ActivityView.tsx     # Activity log
│       ├── SecurityCenter.tsx   # Security overview
│       └── SettingsView.tsx     # Application settings
├── tests/                        # Frontend tests
│   ├── setup.ts                 # Test setup
│   ├── vault-state.test.ts      # Vault state tests
│   └── security.test.ts         # Security tests
├── docs/                         # Documentation
│   ├── architecture.md
│   ├── threat-model.md
│   ├── cryptography.md
│   ├── vault-format.md
│   ├── backup.md
│   ├── development.md
│   ├── security.md
│   └── release.md
├── package.json                  # Frontend dependencies
├── tsconfig.json                 # TypeScript config
├── vite.config.ts                # Vite config
├── tailwind.config.js            # Tailwind config
├── vitest.config.ts              # Vitest config
└── .gitignore
```

## Architecture

### Rust Backend

The Rust backend provides:

1. **Crypto Module**: AES-256-GCM encryption/decryption with Argon2id KDF
2. **Database Module**: SQLite operations for vault storage
3. **Vault Module**: Domain model and business logic
4. **CLI Module**: Command-line interface

### React Frontend

The frontend provides:

1. **Pages**: Dashboard, Vault, Search, Collections, Secrets, Environment, Activity, Security, Settings
2. **Components**: Reusable UI components
3. **State**: React state management with hooks
4. **Styling**: Tailwind CSS with dark theme

### Communication

Frontend and backend communicate via Tauri IPC:

```
React Component → Tauri invoke() → Rust Command → Response
```

## Testing

### Running Tests

```bash
# Frontend
npm test

# Backend
cd src-tauri && cargo test

# All tests
npm test && cd src-tauri && cargo test
```

### Test Categories

#### Unit Tests

- Crypto functions (encrypt, decrypt, key derivation)
- Vault model operations
- Database CRUD operations
- Search logic

#### Integration Tests

- Full encrypt/decrypt roundtrips
- Database operations with encryption
- Serialization/deserialization

#### Security Tests

- Wrong password rejection
- Tampered ciphertext detection
- Invalid backup handling

## Code Quality

### Rust

```bash
cd src-tauri
cargo clippy        # Linting
cargo fmt           # Formatting
cargo audit         # Security audit
```

### TypeScript

```bash
npm run typecheck   # Type checking
npx eslint src/     # Linting (if configured)
```

## Git Workflow

```bash
# Create feature branch
git checkout -b feature/my-feature

# Make changes
# ...

# Run tests
npm test && cd src-tauri && cargo test

# Commit
git add -A
git commit -m "feat: add my feature"

# Push (when ready)
git push origin feature/my-feature
```

## Common Issues

### Build Failures

- Ensure Rust toolchain is up to date: `rustup update`
- Clear build cache: `cd src-tauri && cargo clean`
- Reinstall dependencies: `rm -rf node_modules && npm install`

### Test Failures

- Check Rust version: `rustc --version`
- Check Node version: `node --version`
- Run with verbose output: `cargo test -- --nocapture`

### Desktop App Issues

- Ensure WebView2 is installed (Windows)
- Check Tauri prerequisites for your platform
- Run `npm run tauri dev` for development with hot reload
