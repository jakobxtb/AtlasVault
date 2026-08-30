# AtlasVault Backup & Restore

## Overview

AtlasVault supports encrypted backup export and import. Backups are encrypted with the same vault password and encryption parameters.

## Export

### Using CLI

```bash
atlasvault export --output ~/backups/vault-2024-01-22.atlasvault
```

You will be prompted for your vault password.

### Using Desktop App

1. Go to Settings → Backup & Restore
2. Click "Export Backup"
3. Enter vault password
4. Choose save location
5. File saved as `.atlasvault`

### Backup File Format

The `.atlasvault` file is a JSON-encrypted payload:

```json
{
  "salt": "base64...",
  "nonce": "base64...",
  "ciphertext": "base64-encoded-encrypted-database",
  "algorithm": "AES-256-GCM",
  "kdf": "Argon2id",
  "kdf_params": {
    "m_cost": 65536,
    "t_cost": 3,
    "p_cost": 4
  }
}
```

The ciphertext is the entire SQLite database, base64-encoded, then encrypted with your vault password.

## Import

### Using CLI

```bash
atlasvault import --backup ~/backups/vault-2024-01-22.atlasvault
```

You will be prompted for the backup password.

### Using Desktop App

1. Go to Settings → Backup & Restore
2. Click "Import Backup"
3. Select `.atlasvault` file
4. Enter backup password
5. Database restored

## Security

### Encryption

- Same AES-256-GCM encryption as vault items
- Same Argon2id key derivation
- Password required for both export and import

### File Protection

| Protection | Mechanism |
|-----------|-----------|
| Confidentiality | AES-256-GCM encryption |
| Integrity | GCM authentication tag |
| Tamper detection | Decryption fails on modification |

### Recommendations

1. **Store securely**: Treat backups like the vault itself
2. **Don't share without password**: Backup + password = full access
3. **Test restores**: Verify backups work periodically
4. **Multiple locations**: Keep backups in different physical locations
5. **Versioning**: Keep multiple backup versions

## Backup Best Practices

### Schedule

- Export after adding significant secrets
- Regular weekly/monthly exports
- Before major changes or upgrades

### Storage

- Encrypted USB drive
- Secure cloud storage (encrypted)
- Safe deposit box for critical backups

### Verification

```bash
# Verify backup can be imported
atlasvault import --backup test-backup.atlasvault
# Check vault status
atlasvault status
```

## Limitations

- No incremental backups (full backup each time)
- No backup encryption with separate key (uses vault password)
- No automated backup scheduling (manual or external cron)
- Backup includes all metadata (titles, types, tags)

## Disaster Recovery

### Scenarios

| Scenario | Recovery |
|----------|----------|
| Password forgotten | Cannot recover — no master recovery |
| Database corrupted | Restore from backup |
| Device lost | Restore backup on new device |
| Backup corrupted | Use another backup version |
| Password compromised | Change password, re-encrypt vault |

### Recovery Steps

1. Install AtlasVault on new device
2. Run `atlasvault import --backup backup.atlasvault`
3. Enter backup password
4. Verify vault status: `atlasvault status`
5. Change password if compromise suspected
