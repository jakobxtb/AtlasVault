# AtlasVault Vault Format

## Overview

The vault format defines how data is stored locally in AtlasVault. All sensitive content is encrypted at rest.

## Storage Architecture

### Database Location

```
~/.atlasvault/vault.db
```

### File Format

- **Format**: SQLite 3
- **Encryption**: Application-level (AES-256-GCM)
- **OS-level**: Recommended full-disk encryption

## Schema

### vault_meta Table

Stores vault configuration and metadata.

```sql
CREATE TABLE vault_meta (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    created_at TEXT NOT NULL,          -- ISO 8601
    updated_at TEXT NOT NULL,          -- ISO 8601
    encryption_algorithm TEXT NOT NULL DEFAULT 'AES-256-GCM',
    kdf TEXT NOT NULL DEFAULT 'Argon2id'
);
```

### collections Table

Organizational grouping for items.

```sql
CREATE TABLE collections (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    icon TEXT,
    color TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);
```

### items Table

Core vault items with encrypted payloads.

```sql
CREATE TABLE items (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,                -- NOT encrypted (searchable)
    item_type TEXT NOT NULL,            -- NOT encrypted (filterable)
    tags TEXT NOT NULL DEFAULT '[]',    -- NOT encrypted (searchable)
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    encrypted_payload TEXT NOT NULL     -- JSON-encoded EncryptedPayload
);
```

## Item Types

| Type | Description | Example |
|------|-------------|---------|
| `note` | General encrypted notes | Meeting notes, documentation |
| `secret` | API keys, tokens, passwords | AWS keys, API tokens |
| `environment_variable` | Key-value environment vars | DATABASE_URL, API_KEY |
| `recovery_code` | Account recovery codes | 2FA backup codes |
| `project_credential` | Project-specific credentials | SSH keys, deploy tokens |
| `secure_snippet` | Code snippets with secrets | Config files, scripts |

## Encrypted Payload Format

### JSON Structure

```json
{
  "salt": "base64-encoded-32-bytes",
  "nonce": "base64-encoded-12-bytes",
  "ciphertext": "base64-encoded-ciphertext-with-tag",
  "algorithm": "AES-256-GCM",
  "kdf": "Argon2id",
  "kdf_params": {
    "m_cost": 65536,
    "t_cost": 3,
    "p_cost": 4
  }
}
```

### Field Descriptions

| Field | Type | Description |
|-------|------|-------------|
| `salt` | String | Base64-encoded 32-byte random salt |
| `nonce` | String | Base64-encoded 12-byte random nonce |
| `ciphertext` | String | Base64-encoded AES-GCM ciphertext + tag |
| `algorithm` | String | Encryption algorithm identifier |
| `kdf` | String | Key derivation function identifier |
| `kdf_params` | Object | KDF parameters for key derivation |

### Binary Layout

```
Encrypted Payload (before base64 encoding):
┌──────────────────────────────────────────────────┐
│ Ciphertext (variable length) │ GCM Tag (16 bytes) │
└──────────────────────────────────────────────────┘
```

The GCM tag provides authentication — any tampering is detected.

## Item JSON Example

### Stored in Database (encrypted)

```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "title": "AWS Access Key",
  "item_type": "secret",
  "tags": ["aws", "production"],
  "created_at": "2024-01-22T10:00:00Z",
  "updated_at": "2024-01-22T14:30:00Z",
  "encrypted_payload": {
    "salt": "a2V5c2FsdA==",
    "nonce": "bm9uY2U=",
    "ciphertext": "ZW5jcnlwdGVkZGF0YQ==",
    "algorithm": "AES-256-GCM",
    "kdf": "Argon2id",
    "kdf_params": {
      "m_cost": 65536,
      "t_cost": 3,
      "p_cost": 4
    }
  }
}
```

### Decrypted (in memory only)

```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "title": "AWS Access Key",
  "item_type": "secret",
  "tags": ["aws", "production"],
  "content": {
    "access_key_id": "AKIAIOSFODNN7EXAMPLE",
    "secret_access_key": "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY",
    "region": "us-east-1"
  }
}
```

## Backup Format (.atlasvault)

### Structure

The `.atlasvault` file is a JSON file containing an encrypted payload:

```json
{
  "salt": "base64...",
  "nonce": "base64...",
  "ciphertext": "base64...",
  "algorithm": "AES-256-GCM",
  "kdf": "Argon2id",
  "kdf_params": { ... }
}
```

The ciphertext contains the entire SQLite database, base64-encoded, then encrypted.

### Import Process

1. Read `.atlasvault` file
2. Parse JSON to get encrypted payload
3. Prompt for password
4. Derive key using Argon2id
5. Decrypt payload
6. Decode base64 to get SQLite database
7. Write to `~/.atlasvault/vault.db`

## Indexes

```sql
CREATE INDEX idx_items_type ON items(item_type);
CREATE INDEX idx_items_updated ON items(updated_at);
```

These indexes enable efficient filtering by type and sorting by update time.

## Search Architecture

### Approach: In-Memory Search

AtlasVault does NOT maintain an unencrypted search index. Search is performed:

1. Load all items from SQLite
2. Search only against: title, tags, item_type
3. Encrypted payload is never searched
4. Results displayed without decryption

### Tradeoff

| Property | Value |
|----------|-------|
| Search speed | Fast (small dataset) |
| Memory usage | Low (titles/tags only) |
| Security | No sensitive data indexed |
| Scalability | Limited by dataset size |

### Limitations

- Cannot search encrypted content without decryption
- Full-text search not supported
- Large vaults may have slower search
- No fuzzy matching
