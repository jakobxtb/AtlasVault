// AtlasVault Integration Tests
//
// Tests for encryption, decryption, key derivation, tamper detection,
// vault locking, serialization, and database operations.

use atlasvault_lib::crypto;
use atlasvault_lib::vault::{VaultItem, Vault, VaultMeta, ItemType};
use atlasvault_lib::db::VaultDatabase;
use tempfile::NamedTempFile;

// ==========================================
// Encryption / Decryption Tests
// ==========================================

#[test]
fn test_encrypt_decrypt_roundtrip() {
    let password = "test-password-123!";
    let plaintext = "This is sensitive data that must be encrypted";

    let encrypted = crypto::encrypt(plaintext, password).unwrap();
    let decrypted = crypto::decrypt(&encrypted, password).unwrap();

    assert_eq!(plaintext, decrypted);
}

#[test]
fn test_wrong_password_fails_decryption() {
    let password = "correct-password";
    let wrong_password = "wrong-password";
    let plaintext = "Secret data";

    let encrypted = crypto::encrypt(plaintext, password).unwrap();
    let result = crypto::decrypt(&encrypted, wrong_password);

    assert!(result.is_err(), "Decryption with wrong password should fail");
}

#[test]
fn test_different_nonces_produce_different_ciphertexts() {
    let password = "test-password";
    let plaintext = "Same message encrypted twice";

    let enc1 = crypto::encrypt(plaintext, password).unwrap();
    let enc2 = crypto::encrypt(plaintext, password).unwrap();

    // Same plaintext must produce different ciphertexts (random nonce)
    assert_ne!(enc1.ciphertext, enc2.ciphertext);
    assert_ne!(enc1.nonce, enc2.nonce);
    // But salt should also be different (random)
    assert_ne!(enc1.salt, enc2.salt);
}

#[test]
fn test_encrypt_empty_plaintext() {
    let password = "test-password";
    let plaintext = "";

    let encrypted = crypto::encrypt(plaintext, password).unwrap();
    let decrypted = crypto::decrypt(&encrypted, password).unwrap();

    assert_eq!(plaintext, decrypted);
}

#[test]
fn test_encrypt_large_payload() {
    let password = "test-password";
    let plaintext = "x".repeat(1_000_000); // 1MB

    let encrypted = crypto::encrypt(&plaintext, password).unwrap();
    let decrypted = crypto::decrypt(&encrypted, password).unwrap();

    assert_eq!(plaintext, decrypted);
}

#[test]
fn test_encrypt_unicode_payload() {
    let password = "test-password";
    let plaintext = "日本語テスト 🔐🔑 数据加密";

    let encrypted = crypto::encrypt(plaintext, password).unwrap();
    let decrypted = crypto::decrypt(&encrypted, password).unwrap();

    assert_eq!(plaintext, decrypted);
}

// ==========================================
// Key Derivation Tests
// ==========================================

#[test]
fn test_key_derivation_deterministic() {
    let password = "test-password";
    let salt = [1u8; 32];

    let key1 = crypto::derive_key(password, &salt).unwrap();
    let key2 = crypto::derive_key(password, &salt).unwrap();

    assert_eq!(key1, key2, "Same password+salt should produce same key");
}

#[test]
fn test_key_derivation_different_salts() {
    let password = "test-password";
    let salt1 = [1u8; 32];
    let salt2 = [2u8; 32];

    let key1 = crypto::derive_key(password, &salt1).unwrap();
    let key2 = crypto::derive_key(password, &salt2).unwrap();

    assert_ne!(key1, key2, "Different salts should produce different keys");
}

#[test]
fn test_key_derivation_different_passwords() {
    let salt = [1u8; 32];

    let key1 = crypto::derive_key("password-one", &salt).unwrap();
    let key2 = crypto::derive_key("password-two", &salt).unwrap();

    assert_ne!(key1, key2, "Different passwords should produce different keys");
}

#[test]
fn test_key_is_256_bits() {
    let password = "test-password";
    let salt = [0u8; 32];
    let key = crypto::derive_key(password, &salt).unwrap();

    assert_eq!(key.len(), 32, "Key should be 256 bits (32 bytes)");
}

// ==========================================
// Tamper Detection Tests
// ==========================================

#[test]
fn test_tampered_ciphertext_fails() {
    let password = "test-password";
    let plaintext = "Sensitive data";

    let mut payload = crypto::encrypt(plaintext, password).unwrap();

    // Tamper with the ciphertext by modifying one character
    let mut bytes = base64::Engine::decode(
        &base64::engine::general_purpose::STANDARD,
        &payload.ciphertext,
    ).unwrap();
    bytes[0] ^= 0xFF;
    payload.ciphertext = base64::Engine::encode(
        &base64::engine::general_purpose::STANDARD,
        &bytes,
    );

    let result = crypto::decrypt(&payload, password);
    assert!(result.is_err(), "Tampered ciphertext should fail decryption");
}

#[test]
fn test_tampered_salt_fails() {
    let password = "test-password";
    let plaintext = "Sensitive data";

    let mut payload = crypto::encrypt(plaintext, password).unwrap();

    // Modify the salt - this should change the derived key and fail
    let mut bytes = base64::Engine::decode(
        &base64::engine::general_purpose::STANDARD,
        &payload.salt,
    ).unwrap();
    bytes[0] ^= 0xFF;
    payload.salt = base64::Engine::encode(
        &base64::engine::general_purpose::STANDARD,
        &bytes,
    );

    let result = crypto::decrypt(&payload, password);
    assert!(result.is_err(), "Tampered salt should fail decryption");
}

#[test]
fn test_tampered_nonce_fails() {
    let password = "test-password";
    let plaintext = "Sensitive data";

    let mut payload = crypto::encrypt(plaintext, password).unwrap();

    let mut bytes = base64::Engine::decode(
        &base64::engine::general_purpose::STANDARD,
        &payload.nonce,
    ).unwrap();
    bytes[0] ^= 0xFF;
    payload.nonce = base64::Engine::encode(
        &base64::engine::general_purpose::STANDARD,
        &bytes,
    );

    let result = crypto::decrypt(&payload, password);
    assert!(result.is_err(), "Tampered nonce should fail decryption");
}

// ==========================================
// Vault Item Tests
// ==========================================

#[test]
fn test_vault_item_creation_and_decryption() {
    let item = VaultItem::new(
        "API Key",
        "secret",
        &["aws".to_string(), "production".to_string()],
        "AKIA1234567890ABCDEF",
        "vault-password",
    )
    .unwrap();

    assert_eq!(item.title, "API Key");
    assert_eq!(item.item_type, "secret");
    assert_eq!(item.tags.len(), 2);

    let decrypted = item.decrypt_payload("vault-password").unwrap();
    assert_eq!(decrypted, "AKIA1234567890ABCDEF");
}

#[test]
fn test_vault_item_wrong_password() {
    let item = VaultItem::new(
        "Secret",
        "secret",
        &[],
        "classified-data",
        "correct-password",
    )
    .unwrap();

    let result = item.decrypt_payload("wrong-password");
    assert!(result.is_err());
}

#[test]
fn test_vault_item_types() {
    let types = vec![
        ("note", ItemType::Note),
        ("secret", ItemType::Secret),
        ("environment_variable", ItemType::EnvironmentVariable),
        ("recovery_code", ItemType::RecoveryCode),
        ("project_credential", ItemType::ProjectCredential),
        ("secure_snippet", ItemType::SecureSnippet),
    ];

    for (str_val, expected) in types {
        let parsed = ItemType::from_str(str_val).unwrap();
        assert_eq!(parsed, expected);
        assert_eq!(parsed.as_str(), str_val);
    }
}

#[test]
fn test_vault_item_invalid_type() {
    let result = ItemType::from_str("invalid_type");
    assert!(result.is_err());
}

// ==========================================
// Vault Creation Tests
// ==========================================

#[test]
fn test_vault_creation() {
    let vault = Vault::new("secure-password-123!").unwrap();
    assert!(!vault.id.is_empty());
    assert_eq!(vault.state().is_unlocked, false);
}

#[test]
fn test_vault_rejects_weak_password() {
    let result = Vault::new("short");
    assert!(result.is_err(), "Passwords under 8 chars should be rejected");
}

// ==========================================
// Serialization Tests
// ==========================================

#[test]
fn test_vault_item_serialization_roundtrip() {
    let item = VaultItem::new(
        "Test",
        "note",
        &["tag1".to_string()],
        "content",
        "password",
    )
    .unwrap();

    let json = serde_json::to_string(&item).unwrap();
    let deserialized: VaultItem = serde_json::from_str(&json).unwrap();

    assert_eq!(deserialized.id, item.id);
    assert_eq!(deserialized.title, item.title);
    assert_eq!(deserialized.item_type, item.item_type);
}

#[test]
fn test_encrypted_payload_serialization() {
    let payload = crypto::encrypt("test data", "password").unwrap();
    let json = serde_json::to_string(&payload).unwrap();
    let deserialized: crypto::EncryptedPayload = serde_json::from_str(&json).unwrap();

    // Should be able to decrypt the deserialized payload
    let decrypted = crypto::decrypt(&deserialized, "password").unwrap();
    assert_eq!(decrypted, "test data");
}

// ==========================================
// Database Tests
// ==========================================

#[test]
fn test_database_creation_and_item_storage() {
    let tmp = NamedTempFile::new().unwrap();
    let db = VaultDatabase::open(tmp.path().to_str().unwrap()).unwrap();

    let item = VaultItem::new(
        "Database Test",
        "secret",
        &["test".to_string()],
        "secret-data-here",
        "password123",
    )
    .unwrap();

    db.save_item(&item).unwrap();
    let items = db.get_items().unwrap();

    assert_eq!(items.len(), 1);
    assert_eq!(items[0].title, "Database Test");

    // Verify the encrypted payload can be decrypted
    let decrypted = items[0].decrypt_payload("password123").unwrap();
    assert_eq!(decrypted, "secret-data-here");
}

#[test]
fn test_database_delete_item() {
    let tmp = NamedTempFile::new().unwrap();
    let db = VaultDatabase::open(tmp.path().to_str().unwrap()).unwrap();

    let item = VaultItem::new("Delete Me", "note", &[], "content", "pw").unwrap();
    db.save_item(&item).unwrap();
    assert_eq!(db.count_items().unwrap(), 1);

    db.delete_item(&item.id).unwrap();
    assert_eq!(db.count_items().unwrap(), 0);
}

#[test]
fn test_database_search() {
    let tmp = NamedTempFile::new().unwrap();
    let db = VaultDatabase::open(tmp.path().to_str().unwrap()).unwrap();

    db.save_item(&VaultItem::new("AWS Key", "secret", &[], "d", "pw").unwrap()).unwrap();
    db.save_item(&VaultItem::new("Azure Config", "note", &[], "d", "pw").unwrap()).unwrap();
    db.save_item(&VaultItem::new("GCP Service", "secret", &[], "d", "pw").unwrap()).unwrap();

    let results = db.search_items("AWS").unwrap();
    assert_eq!(results.len(), 1);
    assert_eq!(results[0].title, "AWS Key");

    let results = db.search_items("Config").unwrap();
    assert_eq!(results.len(), 1);

    let results = db.search_items("nonexistent").unwrap();
    assert_eq!(results.len(), 0);
}

#[test]
fn test_database_vault_meta() {
    let tmp = NamedTempFile::new().unwrap();
    let db = VaultDatabase::open(tmp.path().to_str().unwrap()).unwrap();

    let meta = VaultMeta {
        id: "test-vault".to_string(),
        name: "Test Vault".to_string(),
        created_at: chrono::Utc::now(),
        updated_at: chrono::Utc::now(),
        encryption_algorithm: "AES-256-GCM".to_string(),
        kdf: "Argon2id".to_string(),
    };

    db.save_vault_meta(&meta).unwrap();
    let retrieved = db.get_vault_meta().unwrap().unwrap();
    assert_eq!(retrieved.name, "Test Vault");
    assert_eq!(retrieved.encryption_algorithm, "AES-256-GCM");
}

// ==========================================
// Security Edge Cases
// ==========================================

#[test]
fn test_modified_ciphertext_rejected() {
    let password = "secure-password";
    let payload = crypto::encrypt("real data", password).unwrap();

    let mut tampered = payload.clone();
    let mut bytes = base64::Engine::decode(
        &base64::engine::general_purpose::STANDARD,
        &tampered.ciphertext,
    ).unwrap();
    // Flip bits in the middle
    let mid = bytes.len() / 2;
    bytes[mid] = bytes[mid].wrapping_add(1);
    tampered.ciphertext = base64::Engine::encode(
        &base64::engine::general_purpose::STANDARD,
        &bytes,
    );

    let result = crypto::decrypt(&tampered, password);
    assert!(result.is_err(), "Modified ciphertext must be rejected");
}

#[test]
fn test_empty_password_still_works() {
    // Empty string password is allowed for crypto operations (vault itself enforces min length)
    let password = "";
    let plaintext = "data";

    let encrypted = crypto::encrypt(plaintext, password).unwrap();
    let decrypted = crypto::decrypt(&encrypted, password).unwrap();
    assert_eq!(plaintext, decrypted);
}
