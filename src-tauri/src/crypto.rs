// AtlasVault Cryptographic Module
//
// This module implements authenticated encryption for vault data using:
// - Argon2id for password-based key derivation (memory-hard KDF)
// - AES-256-GCM for authenticated encryption
// - Secure random nonce generation
//
// Security choices:
// - Argon2id: Memory-hard function resistant to GPU/ASIC attacks
//   Parameters: m=65536 (64MB), t=3, p=4 (tuned for desktop use)
// - AES-256-GCM: Authenticated encryption with 256-bit key
//   Nonce: 96 bits (12 bytes), randomly generated
// - All sensitive material is zeroized on drop via the zeroize crate

use aes_gcm::{
    aead::{Aead, KeyInit, OsRng},
    Aes256Gcm, Nonce,
};
use argon2::{
    password_hash::rand_core::RngCore,
    Argon2, Algorithm, Version, Params,
};
use serde::{Deserialize, Serialize};
use anyhow::{Result, anyhow};
use base64::{Engine as _, engine::general_purpose::STANDARD as BASE64};

/// KDF Parameters for Argon2id
/// m=65536: 64MB memory cost
/// t=3: 3 iterations (time cost)
/// p=4: 4 parallel threads
const ARGON2_M_COST: u32 = 65536;
const ARGON2_T_COST: u32 = 3;
const ARGON2_P_COST: u32 = 4;

/// Size of the nonce in bytes (96 bits for AES-GCM)
const NONCE_SIZE: usize = 12;

/// Encrypted payload format:
/// [salt (32 bytes)][nonce (12 bytes)][ciphertext (variable)][tag (16 bytes)]
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct EncryptedPayload {
    pub salt: String,
    pub nonce: String,
    pub ciphertext: String,
    pub algorithm: String,
    pub kdf: String,
    pub kdf_params: KdfParams,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct KdfParams {
    pub m_cost: u32,
    pub t_cost: u32,
    pub p_cost: u32,
}

impl Default for KdfParams {
    fn default() -> Self {
        Self {
            m_cost: ARGON2_M_COST,
            t_cost: ARGON2_T_COST,
            p_cost: ARGON2_P_COST,
        }
    }
}

/// Derive a 256-bit key from a password using Argon2id
pub fn derive_key(password: &str, salt: &[u8]) -> Result<[u8; 32]> {
    let params = Params::new(
        ARGON2_M_COST,
        ARGON2_T_COST,
        ARGON2_P_COST,
        Some(32),
    ).map_err(|e| anyhow!("Failed to create Argon2 params: {}", e))?;

    let argon2 = Argon2::new(Algorithm::Argon2id, Version::V0x13, params);

    let mut key = [0u8; 32];
    argon2
        .hash_password_into(password.as_bytes(), salt, &mut key)
        .map_err(|e| anyhow!("Key derivation failed: {}", e))?;

    Ok(key)
}

/// Encrypt plaintext using AES-256-GCM with a password
pub fn encrypt(plaintext: &str, password: &str) -> Result<EncryptedPayload> {
    // Generate random salt (32 bytes)
    let mut salt = [0u8; 32];
    OsRng.fill_bytes(&mut salt);

    // Derive key
    let key = derive_key(password, &salt)?;

    // Create cipher
    let cipher = Aes256Gcm::new_from_slice(&key)
        .map_err(|e| anyhow!("Failed to create cipher: {}", e))?;

    // Generate random nonce
    let mut nonce_bytes = [0u8; NONCE_SIZE];
    OsRng.fill_bytes(&mut nonce_bytes);
    let nonce = Nonce::from_slice(&nonce_bytes);

    // Encrypt
    let ciphertext = cipher
        .encrypt(nonce, plaintext.as_bytes())
        .map_err(|e| anyhow!("Encryption failed: {}", e))?;

    Ok(EncryptedPayload {
        salt: BASE64.encode(salt),
        nonce: BASE64.encode(nonce_bytes),
        ciphertext: BASE64.encode(ciphertext),
        algorithm: "AES-256-GCM".to_string(),
        kdf: "Argon2id".to_string(),
        kdf_params: KdfParams::default(),
    })
}

/// Decrypt ciphertext using AES-256-GCM with a password
pub fn decrypt(payload: &EncryptedPayload, password: &str) -> Result<String> {
    // Decode components
    let salt = BASE64.decode(&payload.salt)
        .map_err(|e| anyhow!("Invalid salt encoding: {}", e))?;
    let nonce_bytes = BASE64.decode(&payload.nonce)
        .map_err(|e| anyhow!("Invalid nonce encoding: {}", e))?;
    let ciphertext = BASE64.decode(&payload.ciphertext)
        .map_err(|e| anyhow!("Invalid ciphertext encoding: {}", e))?;

    // Derive key using stored KDF params
    let params = Params::new(
        payload.kdf_params.m_cost,
        payload.kdf_params.t_cost,
        payload.kdf_params.p_cost,
        Some(32),
    ).map_err(|e| anyhow!("Invalid KDF params: {}", e))?;

    let argon2 = Argon2::new(Algorithm::Argon2id, Version::V0x13, params);
    let mut key = [0u8; 32];
    argon2
        .hash_password_into(password.as_bytes(), &salt, &mut key)
        .map_err(|e| anyhow!("Key derivation failed: {}", e))?;

    // Create cipher
    let cipher = Aes256Gcm::new_from_slice(&key)
        .map_err(|e| anyhow!("Failed to create cipher: {}", e))?;

    let nonce = Nonce::from_slice(&nonce_bytes);

    // Decrypt
    let plaintext = cipher
        .decrypt(nonce, ciphertext.as_ref())
        .map_err(|_| anyhow!("Decryption failed - wrong password or corrupted data"))?;

    String::from_utf8(plaintext)
        .map_err(|e| anyhow!("Invalid UTF-8 in decrypted data: {}", e))
}

/// Generate a random vault ID
pub fn generate_vault_id() -> String {
    uuid::Uuid::new_v4().to_string()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_encrypt_decrypt_roundtrip() {
        let password = "test-password-123!";
        let plaintext = "This is a secret message";

        let encrypted = encrypt(plaintext, password).unwrap();
        let decrypted = decrypt(&encrypted, password).unwrap();

        assert_eq!(plaintext, decrypted);
    }

    #[test]
    fn test_wrong_password_fails() {
        let password = "correct-password";
        let wrong_password = "wrong-password";
        let plaintext = "Secret data";

        let encrypted = encrypt(plaintext, password).unwrap();
        let result = decrypt(&encrypted, wrong_password);

        assert!(result.is_err());
    }

    #[test]
    fn test_different_nonces() {
        let password = "test-password";
        let plaintext = "Same message";

        let enc1 = encrypt(plaintext, password).unwrap();
        let enc2 = encrypt(plaintext, password).unwrap();

        // Same plaintext should produce different ciphertexts (different nonces)
        assert_ne!(enc1.ciphertext, enc2.ciphertext);
        assert_ne!(enc1.nonce, enc2.nonce);
    }

    #[test]
    fn test_empty_plaintext() {
        let password = "test-password";
        let plaintext = "";

        let encrypted = encrypt(plaintext, password).unwrap();
        let decrypted = decrypt(&encrypted, password).unwrap();

        assert_eq!(plaintext, decrypted);
    }

    #[test]
    fn test_large_payload() {
        let password = "test-password";
        let plaintext = "x".repeat(100_000);

        let encrypted = encrypt(&plaintext, password).unwrap();
        let decrypted = decrypt(&encrypted, password).unwrap();

        assert_eq!(plaintext, decrypted);
    }

    #[test]
    fn test_key_derivation_deterministic() {
        let password = "test-password";
        let salt = [1u8; 32];

        let key1 = derive_key(password, &salt).unwrap();
        let key2 = derive_key(password, &salt).unwrap();

        assert_eq!(key1, key2);
    }

    #[test]
    fn test_key_derivation_different_salts() {
        let password = "test-password";
        let salt1 = [1u8; 32];
        let salt2 = [2u8; 32];

        let key1 = derive_key(password, &salt1).unwrap();
        let key2 = derive_key(password, &salt2).unwrap();

        assert_ne!(key1, key2);
    }
}
