# AtlasVault Security Guide

## Security Overview

AtlasVault is designed to protect sensitive data using industry-standard cryptography. This document covers security practices, limitations, and recommendations.

## What We Protect

### At Rest

- All vault item content is encrypted with AES-256-GCM
- Encryption keys are derived from the user's password via Argon2id
- No plaintext secrets are stored in the database
- Backups are encrypted with the same protection

### In Transit

- **None** — AtlasVault has no network communication
- All operations are local-only
- No data leaves the device

### In Memory

- Decrypted data exists only while the vault is unlocked
- Cryptographic keys are zeroized on drop where practical
- Clipboard contents are cleared after configurable delay

## What We Don't Protect Against

### Physical Access

If an attacker has access to your unlocked device, they can:
- View all vault contents
- Export vault data
- Copy secrets to clipboard

**Mitigation**: Use full-disk encryption, auto-lock, and strong passwords.

### Compromised Operating System

If your OS is compromised (rootkit, keylogger), AtlasVault cannot protect:
- Passwords during entry
- Decrypted data in memory
- Clipboard contents

**Mitigation**: Keep OS updated, use antivirus, avoid suspicious software.

### Zero-Knowledge

AtlasVault is NOT a zero-knowledge system:
- The application has access to decrypted data
- Your password decrypts everything locally
- There is no server-side protection

**Mitigation**: Use a strong, unique master password.

## Security Best Practices

### Master Password

1. **Length**: Use 16+ characters
2. **Uniqueness**: Don't reuse passwords from other services
3. **Complexity**: Mix letters, numbers, and symbols
4. **Memorability**: Use a passphrase you can remember
5. **No sharing**: Never share your master password

### Device Security

1. **Full-disk encryption**: Enable FileVault/BitLocker/LUKS
2. **Strong login password**: Protect device access
3. **Auto-lock**: Configure short auto-lock timeout
4. **OS updates**: Keep operating system patched
5. **Antivirus**: Use reputable security software

### Backup Security

1. **Encrypted backups**: Always use encrypted exports
2. **Secure storage**: Store backups in secure locations
3. **Test restores**: Verify backups work periodically
4. **Multiple locations**: Keep copies in different places

## Security Controls

### Encryption

| Property | Value |
|----------|-------|
| Algorithm | AES-256-GCM |
| Key Size | 256 bits |
| Nonce | 96-bit random |
| Authentication | GCM tag (128 bits) |

### Key Derivation

| Parameter | Value |
|-----------|-------|
| Algorithm | Argon2id |
| Memory | 64 MB |
| Iterations | 3 |
| Parallelism | 4 |
| Output | 32 bytes |

### Auto-Lock

| Setting | Options |
|---------|---------|
| Timeout | 5, 10, 15, 30, 60 minutes |
| Trigger | Inactivity |

### Clipboard Clearing

| Setting | Options |
|---------|---------|
| Delay | 10, 30, 60, 120 seconds |
| Scope | All copied secrets |

## Vulnerability Response

If you discover a security vulnerability:

1. **Don't** open a public issue
2. **Do** report privately via email
3. **Do** provide detailed reproduction steps
4. **Do** allow reasonable time for response

## Security Testing

### Automated Tests

- Encryption/decryption roundtrips
- Wrong password rejection
- Tamper detection (modified ciphertext, salt, nonce)
- Serialization integrity
- Database operations

### Manual Testing

- Lock/unlock behavior
- Auto-lock timeout
- Clipboard clearing
- Backup encryption/decryption
- Import/export with wrong passwords

## Security Recommendations

### For Users

1. Use a strong, unique master password
2. Enable full-disk encryption
3. Keep OS and software updated
4. Store backups securely
5. Review vault activity periodically
6. Don't store vault password digitally

### For Developers

1. Never store plaintext
2. Use well-audited crypto libraries
3. Test security properties thoroughly
4. Review dependencies regularly
5. Follow secure coding practices
6. Document security decisions

## Security Metrics

| Metric | Target |
|--------|--------|
| Encryption strength | 256-bit |
| KDF memory cost | 64 MB |
| KDF iterations | 3 |
| Nonce size | 96 bits |
| Authentication | 128-bit GCM tag |
| Clipboard clear | 30 seconds |
| Auto-lock | 15 minutes |

## Security Roadmap

- [ ] Hardware security key support
- [ ] Biometric unlock (where available)
- [ ] Secure enclave integration
- [ ] Enhanced memory protection
- [ ] Security audit by third party
