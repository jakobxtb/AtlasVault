# AtlasVault Threat Model

## 1. Assets

### Primary Assets

| Asset | Value | Sensitivity |
|-------|-------|-------------|
| Vault password | High | Derives encryption keys |
| Encrypted vault database | High | Contains all encrypted secrets |
| Decrypted secrets | Critical | In-memory only during use |
| Encryption keys | Critical | Derived from password, held in memory |
| Backup files | High | Encrypted but contains all vault data |

### Secondary Assets

| Asset | Value | Sensitivity |
|-------|-------|-------------|
| Vault metadata (titles, types, tags) | Medium | Not encrypted, reveals structure |
| Application configuration | Low | Settings, preferences |
| Activity logs | Medium | Audit trail of operations |

## 2. Threat Actors

### A. Local Attacker (Physical Access)

**Capability**: Physical access to the device (unlocked or locked).

- **Scenario**: Coworker, family member, theft
- **Mitigation**: 
  - Auto-lock after inactivity
  - Strong password requirement
  - Full-disk encryption recommended

### B. Malicious Software

**Capability**: Running code on the user's device.

- **Scenario**: Keyloggers, screen capture, memory scraping
- **Mitigation**:
  - Limited plaintext exposure window
  - Memory zeroization where practical
  - No network communication to exfiltrate

### C. Network Attacker

**Capability**: Intercepting network traffic.

- **Mitigation**:
  - AtlasVault has NO network communication
  - All operations are local-only
  - Not applicable to this architecture

### D. Compromised OS

**Capability**: Full system-level access.

- **Mitigation**:
  - AtlasVault cannot fully protect against this
  - Recommends OS-level security measures
  - Users should keep OS updated

## 3. Attack Surfaces

### 3.1 Password Entry

**Risk**: Password captured during entry.

| Vector | Likelihood | Impact | Mitigation |
|--------|-----------|--------|------------|
| Keylogger | Medium | Critical | OS security, antivirus |
| Screen capture | Low | High | Auto-lock, minimal screen time |
| Shoulder surfing | Low | High | Privacy screen, awareness |

### 3.2 Database File

**Risk**: Encrypted database accessed directly.

| Vector | Likelihood | Impact | Mitigation |
|--------|-----------|--------|------------|
| File copy | Medium | Medium | Encrypted content, useless without password |
| Direct read | Low | Medium | AES-256-GCM, tamper detection |
| Backup theft | Low | High | Encrypted backups, password required |

### 3.3 Memory Exposure

**Risk**: Decrypted data exposed in memory.

| Vector | Likelihood | Impact | Mitigation |
|--------|-----------|--------|------------|
| Memory dump | Low | Critical | Zeroize crate, minimal exposure time |
| Swap file | Low | High | OS-level swap encryption |
| Hibernation | Low | High | Disable or encrypt hibernation file |

### 3.4 Clipboard Exposure

**Risk**: Copied secrets exposed to other applications.

| Vector | Likelihood | Impact | Mitigation |
|--------|-----------|--------|------------|
| Clipboard monitoring | Medium | High | Auto-clear after 30 seconds |
| Clipboard history | Low | High | OS clipboard settings |
| Screenshot | Low | Medium | User awareness |

## 4. Trust Boundaries

### Boundary 1: Application ↔ User

- User provides the master password
- Application displays decrypted data
- **Trust**: Application does not persist plaintext

### Boundary 2: Application ↔ OS

- Application runs in user-space
- OS manages memory, file system, process isolation
- **Trust**: OS provides basic security guarantees

### Boundary 3: Application ↔ File System

- Database stored in user directory
- File permissions restrict access
- **Trust**: OS file permissions

### Boundary 4: Encrypted ↔ Decrypted

- Encryption/decryption happens in Rust backend
- Decrypted data exists only in memory
- **Trust**: Memory is not persisted to disk

## 5. Local Attack Assumptions

We assume the attacker may:

1. Have read access to the application directory
2. Run code on the same machine (but not as root)
3. Monitor network traffic (irrelevant — no network)
4. Have physical access to the device

We assume the attacker does NOT have:

1. The user's master password
2. Root/admin access to the system
3. Ability to modify the running application

## 6. Encryption Analysis

### AES-256-GCM

- **Strength**: 256-bit key, computationally infeasible to brute-force
- **Integrity**: GCM mode provides authenticated encryption
- **Nonce**: 96-bit random, collision probability negligible for vault use
- **Known attacks**: None practical against AES-256-GCM

### Argon2id Key Derivation

- **Memory hardness**: 64 MB per derivation
- **Time cost**: 3 iterations
- **Parallelism**: 4 threads
- **Attack resistance**: GPU/ASIC attacks are memory-bound

### Key Derivation Chain

```
Password + Random Salt (32 bytes)
         ↓
    Argon2id KDF
         ↓
    256-bit Key
         ↓
    AES-256-GCM Encryption
```

## 7. Backup Security

### Exported Backups

- Encrypted with the same AES-256-GCM
- Same password required for decryption
- File contains encrypted database dump
- **Risk**: Backup file + password = full access

### Backup Threats

| Threat | Mitigation |
|--------|------------|
| Backup file theft | Encrypted, useless without password |
| Password compromise | Use strong, unique password |
| Backup integrity | GCM tag detects tampering |

## 8. Recommendations

### For Users

1. Use a strong, unique master password (16+ characters)
2. Enable full-disk encryption (FileVault/BitLocker/LUKS)
3. Keep OS and antivirus updated
4. Store backups in a secure location
5. Don't share your master password
6. Review vault activity periodically

### For Developers

1. Don't store plaintext — ever
2. Use well-audited cryptographic libraries
3. Zeroize sensitive data when possible
4. Test encryption/decryption thoroughly
5. Review the Rust crypto crate dependencies
6. Consider hardware security key support in the future
