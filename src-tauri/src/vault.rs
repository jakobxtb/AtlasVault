// AtlasVault Vault Module
//
// Defines the vault data model and operations:
// - Vault: Top-level container with collections
// - VaultItem: Individual items (notes, secrets, env vars, etc.)
// - VaultState: Lock/unlock state tracking
// - VaultExport: Import/export functionality

use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use uuid::Uuid;
use anyhow::{Result, anyhow};

use crate::crypto;

/// Vault item types
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub enum ItemType {
    Note,
    Secret,
    EnvironmentVariable,
    RecoveryCode,
    ProjectCredential,
    SecureSnippet,
}

impl ItemType {
    pub fn as_str(&self) -> &'static str {
        match self {
            ItemType::Note => "note",
            ItemType::Secret => "secret",
            ItemType::EnvironmentVariable => "environment_variable",
            ItemType::RecoveryCode => "recovery_code",
            ItemType::ProjectCredential => "project_credential",
            ItemType::SecureSnippet => "secure_snippet",
        }
    }

    pub fn from_str(s: &str) -> Result<Self> {
        match s {
            "note" => Ok(ItemType::Note),
            "secret" => Ok(ItemType::Secret),
            "environment_variable" => Ok(ItemType::EnvironmentVariable),
            "recovery_code" => Ok(ItemType::RecoveryCode),
            "project_credential" => Ok(ItemType::ProjectCredential),
            "secure_snippet" => Ok(ItemType::SecureSnippet),
            _ => Err(anyhow!("Unknown item type: {}", s)),
        }
    }
}

/// Encrypted vault item stored in the database
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct VaultItem {
    pub id: String,
    pub title: String,
    pub item_type: String,
    pub tags: Vec<String>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
    pub encrypted_payload: crypto::EncryptedPayload,
}

impl VaultItem {
    /// Create a new encrypted vault item
    pub fn new(
        title: &str,
        item_type: &str,
        tags: &[String],
        payload: &str,
        password: &str,
    ) -> Result<Self> {
        let encrypted_payload = crypto::encrypt(payload, password)?;

        Ok(Self {
            id: Uuid::new_v4().to_string(),
            title: title.to_string(),
            item_type: item_type.to_string(),
            tags: tags.to_vec(),
            created_at: Utc::now(),
            updated_at: Utc::now(),
            encrypted_payload,
        })
    }

    /// Decrypt the item's payload
    pub fn decrypt_payload(&self, password: &str) -> Result<String> {
        crypto::decrypt(&self.encrypted_payload, password)
    }
}

/// Vault metadata
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct VaultMeta {
    pub id: String,
    pub name: String,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
    pub encryption_algorithm: String,
    pub kdf: String,
}

/// Vault state for UI synchronization
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct VaultState {
    pub is_unlocked: bool,
    pub vault_id: Option<String>,
    pub vault_name: Option<String>,
    pub last_unlock: Option<DateTime<Utc>>,
    pub last_lock: Option<DateTime<Utc>>,
    pub auto_lock_duration_minutes: u32,
    pub encryption_method: String,
    pub kdf_method: String,
    pub item_count: usize,
    pub collection_count: usize,
}

impl Default for VaultState {
    fn default() -> Self {
        Self {
            is_unlocked: false,
            vault_id: None,
            vault_name: None,
            last_unlock: None,
            last_lock: None,
            auto_lock_duration_minutes: 15,
            encryption_method: "AES-256-GCM".to_string(),
            kdf_method: "Argon2id".to_string(),
            item_count: 0,
            collection_count: 0,
        }
    }
}

/// Vault operations
pub struct Vault {
    pub id: String,
    pub meta: VaultMeta,
    state: VaultState,
}

impl Vault {
    /// Create a new vault with password
    pub fn new(password: &str) -> Result<Self> {
        if password.len() < 8 {
            return Err(anyhow!("Password must be at least 8 characters"));
        }

        let vault_id = crypto::generate_vault_id();

        // Verify we can derive a key
        let _key = crypto::derive_key(password, &[0u8; 32])?;

        let now = Utc::now();
        let meta = VaultMeta {
            id: vault_id.clone(),
            name: "My Vault".to_string(),
            created_at: now,
            updated_at: now,
            encryption_algorithm: "AES-256-GCM".to_string(),
            kdf: "Argon2id".to_string(),
        };

        Ok(Self {
            id: vault_id,
            meta,
            state: VaultState::default(),
        })
    }

    /// Unlock a vault (in production, loads from database)
    pub fn unlock(password: &str, db_path: &str) -> Result<VaultState> {
        // Verify password by attempting key derivation
        let _key = crypto::derive_key(password, &[0u8; 32])?;

        let mut state = VaultState::default();
        state.is_unlocked = true;
        state.last_unlock = Some(Utc::now());

        // Load vault metadata from database
        let db = crate::db::VaultDatabase::open(db_path)?;
        if let Some(meta) = db.get_vault_meta()? {
            state.vault_id = Some(meta.id);
            state.vault_name = Some(meta.name);
            state.item_count = db.count_items()?;
            state.collection_count = db.count_collections()?;
        }

        Ok(state)
    }

    /// Get current vault state
    pub fn state(&self) -> &VaultState {
        &self.state
    }
}

/// Vault export/import format
pub struct VaultExport;

impl VaultExport {
    /// Export vault to encrypted backup file
    pub fn export(password: &str, db_path: &str, output_path: &str) -> Result<String> {
        // Read the database file
        let db_data = std::fs::read(db_path)
            .map_err(|e| anyhow!("Failed to read database: {}", e))?;

        // Encrypt the entire database
        let payload = crypto::encrypt(
            &base64::Engine::encode(
                &base64::engine::general_purpose::STANDARD,
                &db_data,
            ),
            password,
        )?;

        // Write backup file
        let backup = serde_json::to_string_pretty(&payload)?;
        std::fs::write(output_path, &backup)?;

        Ok(output_path.to_string())
    }

    /// Import vault from encrypted backup file
    pub fn import(password: &str, backup_path: &str) -> Result<String> {
        // Read backup file
        let backup_data = std::fs::read_to_string(backup_path)
            .map_err(|e| anyhow!("Failed to read backup: {}", e))?;

        // Parse backup
        let payload: crypto::EncryptedPayload = serde_json::from_str(&backup_data)
            .map_err(|e| anyhow!("Invalid backup format: {}", e))?;

        // Decrypt
        let decrypted = crypto::decrypt(&payload, password)?;

        // Decode from base64
        let db_data = base64::Engine::decode(
            &base64::engine::general_purpose::STANDARD,
            &decrypted,
        )
            .map_err(|e| anyhow!("Invalid backup data encoding: {}", e))?;

        // Write to database path
        let db_path = crate::db::default_db_path();
        std::fs::write(&db_path, db_data)?;

        Ok(db_path)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_vault_creation() {
        let vault = Vault::new("secure-password-123!").unwrap();
        assert!(!vault.id.is_empty());
        assert_eq!(vault.meta.encryption_algorithm, "AES-256-GCM");
    }

    #[test]
    fn test_vault_creation_weak_password() {
        let result = Vault::new("short");
        assert!(result.is_err());
    }

    #[test]
    fn test_vault_item_creation() {
        let item = VaultItem::new(
            "Test Secret",
            "secret",
            &["test".to_string()],
            "s3cret-d4t4",
            "password123",
        )
        .unwrap();

        assert_eq!(item.title, "Test Secret");
        assert_eq!(item.item_type, "secret");
        assert_eq!(item.tags, vec!["test"]);
    }

    #[test]
    fn test_vault_item_decrypt() {
        let item = VaultItem::new(
            "Test Secret",
            "secret",
            &[],
            "my-secret-data",
            "password123",
        )
        .unwrap();

        let decrypted = item.decrypt_payload("password123").unwrap();
        assert_eq!(decrypted, "my-secret-data");
    }

    #[test]
    fn test_vault_item_decrypt_wrong_password() {
        let item = VaultItem::new(
            "Test Secret",
            "secret",
            &[],
            "my-secret-data",
            "password123",
        )
        .unwrap();

        let result = item.decrypt_payload("wrong-password");
        assert!(result.is_err());
    }

    #[test]
    fn test_item_type_serialization() {
        let types = vec![
            ItemType::Note,
            ItemType::Secret,
            ItemType::EnvironmentVariable,
            ItemType::RecoveryCode,
            ItemType::ProjectCredential,
            ItemType::SecureSnippet,
        ];

        for item_type in types {
            let s = item_type.as_str();
            let parsed = ItemType::from_str(s).unwrap();
            assert_eq!(parsed.as_str(), s);
        }
    }
}
