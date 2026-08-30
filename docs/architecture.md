# AtlasVault Architecture

## System Overview

AtlasVault is a local-first desktop application built with Tauri, providing encrypted storage for sensitive data.

## Components

### 1. Tauri Shell (Desktop Container)

The Tauri framework provides:
- Native window management
- System tray integration
- File system access (sandboxed)
- WebView for rendering the React frontend

### 2. Rust Backend

#### Crypto Module (`crypto.rs`)

Responsible for all cryptographic operations:
- **Key Derivation**: Argon2id with configurable parameters
- **Encryption**: AES-256-GCM authenticated encryption
- **Nonce Generation**: Cryptographically secure random nonces
- **Payload Serialization**: Base64-encoded encrypted payloads

#### Database Module (`db.rs`)

SQLite-based local storage:
- Vault metadata
- Encrypted items (ciphertext only)
- Collections
- Indexes for efficient queries

#### Vault Module (`vault.rs`)

Domain logic:
- Vault creation and unlocking
- Item CRUD operations
- Import/export functionality
- Type definitions

#### CLI Module (`cli.rs`)

Command-line interface:
- Vault initialization
- Status checking
- Encrypted backup export/import
- Non-interactive item listing

### 3. React Frontend

#### Pages

- **Dashboard**: Overview with stats and recent items
- **Vault**: Full item management (CRUD)
- **Search**: In-memory search over titles and tags
- **Collections**: Group organization
- **Secrets**: Secrets-only filtered view
- **Environment**: Environment variable management
- **Activity**: Audit log
- **Security Center**: Health checks and crypto info
- **Settings**: Configuration (auto-lock, clipboard, backup)

#### State Management

React state with `useState` hooks:
- `vaultState`: Lock state, settings
- `password`: In-memory only, never persisted
- Item lists: Local state with mock data (demo)

## Data Flow

```
User Input → React UI → Tauri IPC → Rust Backend → Crypto Module
                                              ↓
                                     SQLite Database
```

### Encryption Flow

1. User provides plaintext + password
2. Random salt generated (32 bytes)
3. Argon2id derives 256-bit key from password + salt
4. Random nonce generated (12 bytes)
5. AES-256-GCM encrypts plaintext
6. Payload (salt + nonce + ciphertext) stored in SQLite

### Decryption Flow

1. Encrypted payload loaded from SQLite
2. Salt extracted from payload
3. Argon2id re-derives key using stored KDF params
4. Nonce extracted from payload
5. AES-256-GCM decrypts and verifies integrity
6. Plaintext returned to UI (in-memory only)

## Security Boundaries

```
┌──────────────────────────────────────────┐
│          Application Process              │
│  ┌──────────────┐  ┌──────────────────┐  │
│  │ React WebView│  │  Rust Backend    │  │
│  │  (Renderer)  │←→│  (Main Process)  │  │
│  └──────────────┘  └────────┬─────────┘  │
│                             │             │
│                    ┌────────▼─────────┐   │
│                    │  SQLite Database │   │
│                    │  (Encrypted)     │   │
│                    └──────────────────┘   │
└──────────────────────────────────────────┘
              ↕ File System
    ┌──────────────────────────┐
    │   OS Security Layer      │
    │   (File permissions,     │
    │    Disk encryption)      │
    └──────────────────────────┘
```

## Design Decisions

### Why AES-256-GCM over ChaCha20-Poly1305?

Both are excellent. AES-256-GCM was chosen because:
- Hardware acceleration (AES-NI) on modern CPUs
- Wide support across platforms
- Well-understood performance characteristics

ChaCha20-Poly1305 is a viable alternative for systems without AES-NI.

### Why Argon2id over scrypt/PBKDF2?

- Memory-hard: Resists GPU/ASIC attacks
- Winner of the Password Hashing Competition
- Configurable memory, time, and parallelism
- Argon2id specifically resists both side-channel and GPU attacks

### Why SQLite over other databases?

- Zero configuration
- Single file database
- Excellent Rust support (`rusqlite`)
- Proven reliability and performance
- Bundled in the application binary

### Why local-first?

- No network dependency
- No cloud attack surface
- User controls their data
- Works offline
- Faster than network-based solutions
