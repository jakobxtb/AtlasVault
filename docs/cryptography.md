# AtlasVault Cryptographic Design

## Overview

AtlasVault uses well-established, audited cryptographic primitives from the Rust ecosystem. No custom cryptography is implemented.

## Algorithms

### Encryption: AES-256-GCM

**Why AES-256-GCM?**

- Industry standard authenticated encryption
- Hardware acceleration (AES-NI) on modern x86/ARM CPUs
- 256-bit key provides 2^256 security margin
- GCM mode provides both confidentiality and integrity
- Widely deployed and thoroughly analyzed

**Implementation**: `aes-gcm` crate (RustCrypto project)

**Parameters**:
- Key size: 256 bits (32 bytes)
- Nonce size: 96 bits (12 bytes)
- Tag size: 128 bits (16 bytes)

### Key Derivation: Argon2id

**Why Argon2id?**

- Winner of the Password Hashing Competition (2015)
- Memory-hard: Resists GPU and ASIC attacks
- Argon2id variant resists both side-channel and GPU attacks
- Configurable parameters for different security/performance tradeoffs

**Implementation**: `argon2` crate (RustCrypto project)

**Parameters**:

| Parameter | Value | Description |
|-----------|-------|-------------|
| Algorithm | Argon2id | Hybrid of Argon2i and Argon2d |
| Memory (m) | 65536 KB | 64 MB memory cost |
| Iterations (t) | 3 | Time cost |
| Parallelism (p) | 4 | Thread count |
| Output | 32 bytes | 256-bit derived key |
| Salt | 32 bytes | Random per-operation |

## Encryption Process

### Encrypt

```
Input: plaintext, password
Output: EncryptedPayload

1. Generate random 32-byte salt using OsRng
2. Derive 256-bit key using Argon2id(password, salt)
3. Generate random 12-byte nonce using OsRng
4. Encrypt plaintext using AES-256-GCM(key, nonce)
5. Return {salt, nonce, ciphertext+tag, algorithm, kdf, kdf_params}
```

### Decrypt

```
Input: EncryptedPayload, password
Output: plaintext

1. Decode salt, nonce, ciphertext from base64
2. Reconstruct Argon2id with stored parameters
3. Derive 256-bit key using Argon2id(password, salt)
4. Decrypt using AES-256-GCM(key, nonce, ciphertext)
5. Return plaintext (or error if authentication fails)
```

## Security Properties

### Confidentiality

- AES-256 provides 256-bit security against brute-force
- Each encryption uses a unique random nonce
- Same plaintext produces different ciphertext each time

### Integrity

- GCM mode includes a 128-bit authentication tag
- Any modification to ciphertext is detected
- Tampered data is rejected during decryption

### Key Derivation Security

- Argon2id is memory-hard (64 MB per derivation)
- Resists GPU/ASIC-accelerated attacks
- Random salt prevents rainbow tables
- Multiple iterations increase time cost

## Random Number Generation

All random values are generated using `OsRng` from the `rand` crate, which uses the operating system's cryptographically secure random number generator:

- `/dev/urandom` on Linux
- `SecRandomCopyBytes` on macOS
- `BCryptGenRandom` on Windows

## Memory Safety

### Zeroization

The `zeroize` crate is used to clear sensitive data from memory:

- Cryptographic keys are zeroized on drop
- Password handling uses `Zeroize` trait where practical

### Limitations

- Decrypted plaintext exists in memory during use
- JavaScript heap (WebView) may contain copies
- Swap files may contain sensitive data (mitigated by OS encryption)
- Memory dumps could expose secrets (mitigated by OS security)

## What We Don't Do

1. **No custom crypto**: All primitives are from audited crates
2. **No key storage**: Keys are derived, never stored
3. **No network**: No TLS/SSL needed (local-only)
4. **No key rotation**: Single password for vault lifetime
5. **No multi-user**: Single-user local application

## Crate Audit Trail

| Crate | Version | Purpose | Audit Status |
|-------|---------|---------|-------------|
| `aes-gcm` | 0.10 | AES-256-GCM | RustCrypto, well-audited |
| `argon2` | 0.5 | Key derivation | RustCrypto, well-audited |
| `rand` | 0.8 | RNG | Well-audited, uses OS CSPRNG |
| `zeroize` | 1. | Memory clearing | RustCrypto, well-audited |

## Tradeoffs

### Chosen Tradeoffs

| Decision | Pros | Cons |
|----------|------|------|
| AES-256-GCM | Fast, hardware-accelerated | Fixed nonce size |
| Argon2id | Memory-hard, secure | Slower than PBKDF2 |
| 64 MB memory | Good GPU resistance | Higher RAM usage |
| Local-only | No network risk | No cloud backup |

### Future Considerations

- ChaCha20-Poly1305 for non-AES-NI platforms
- Argon2id parameter tuning for different hardware
- Hardware security key integration
- Envelope encryption for large datasets
