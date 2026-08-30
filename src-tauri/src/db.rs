// AtlasVault Database Module
//
// SQLite-based storage for vault data.
// All sensitive fields are stored encrypted.
// The database itself is not encrypted (relies on OS file system encryption
// and the application's own encryption layer).

use rusqlite::{Connection, params};
use anyhow::{Result, anyhow};
use chrono::Utc;

use crate::vault::{VaultItem, VaultMeta};

/// Default database path in user's local data directory
pub fn default_db_path() -> String {
    let home = std::env::var("HOME")
        .or_else(|_| std::env::var("USERPROFILE"))
        .unwrap_or_else(|_| ".".to_string());
    format!("{}/.atlasvault/vault.db", home)
}

/// Vault database operations
pub struct VaultDatabase {
    conn: Connection,
}

impl VaultDatabase {
    /// Open or create a vault database
    pub fn open(path: &str) -> Result<Self> {
        // Ensure parent directory exists
        if let Some(parent) = std::path::Path::new(path).parent() {
            std::fs::create_dir_all(parent)
                .map_err(|e| anyhow!("Failed to create database directory: {}", e))?;
        }

        let conn = Connection::open(path)
            .map_err(|e| anyhow!("Failed to open database: {}", e))?;

        let db = Self { conn };
        db.initialize()?;
        Ok(db)
    }

    /// Initialize database schema
    fn initialize(&self) -> Result<()> {
        self.conn.execute_batch(
            "CREATE TABLE IF NOT EXISTS vault_meta (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL,
                encryption_algorithm TEXT NOT NULL DEFAULT 'AES-256-GCM',
                kdf TEXT NOT NULL DEFAULT 'Argon2id'
            );

            CREATE TABLE IF NOT EXISTS collections (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                description TEXT,
                icon TEXT,
                color TEXT,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS items (
                id TEXT PRIMARY KEY,
                title TEXT NOT NULL,
                item_type TEXT NOT NULL,
                tags TEXT NOT NULL DEFAULT '[]',
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL,
                encrypted_payload TEXT NOT NULL
            );

            CREATE INDEX IF NOT EXISTS idx_items_type ON items(item_type);
            CREATE INDEX IF NOT EXISTS idx_items_updated ON items(updated_at);
            ",
        )
        .map_err(|e| anyhow!("Failed to initialize database: {}", e))?;

        Ok(())
    }

    /// Save vault metadata
    pub fn save_vault_meta(&self, meta: &VaultMeta) -> Result<()> {
        self.conn.execute(
            "INSERT OR REPLACE INTO vault_meta (id, name, created_at, updated_at, encryption_algorithm, kdf)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
            params![
                meta.id,
                meta.name,
                meta.created_at.to_rfc3339(),
                meta.updated_at.to_rfc3339(),
                meta.encryption_algorithm,
                meta.kdf,
            ],
        )
        .map_err(|e| anyhow!("Failed to save vault meta: {}", e))?;

        Ok(())
    }

    /// Get vault metadata
    pub fn get_vault_meta(&self) -> Result<Option<VaultMeta>> {
        let mut stmt = self.conn
            .prepare("SELECT id, name, created_at, updated_at, encryption_algorithm, kdf FROM vault_meta LIMIT 1")
            .map_err(|e| anyhow!("Failed to prepare query: {}", e))?;

        let mut rows = stmt.query([])
            .map_err(|e| anyhow!("Failed to query: {}", e))?;

        if let Some(row) = rows.next()
            .map_err(|e| anyhow!("Failed to read row: {}", e))?
        {
            Ok(Some(VaultMeta {
                id: row.get(0)?,
                name: row.get(1)?,
                created_at: chrono::DateTime::parse_from_rfc3339(&row.get::<_, String>(2)?)
                    .map(|dt| dt.with_timezone(&Utc))
                    .unwrap_or_else(|_| Utc::now()),
                updated_at: chrono::DateTime::parse_from_rfc3339(&row.get::<_, String>(3)?)
                    .map(|dt| dt.with_timezone(&Utc))
                    .unwrap_or_else(|_| Utc::now()),
                encryption_algorithm: row.get(4)?,
                kdf: row.get(5)?,
            }))
        } else {
            Ok(None)
        }
    }

    /// Save a vault item
    pub fn save_item(&self, item: &VaultItem) -> Result<()> {
        let tags_json = serde_json::to_string(&item.tags)
            .map_err(|e| anyhow!("Failed to serialize tags: {}", e))?;
        let payload_json = serde_json::to_string(&item.encrypted_payload)
            .map_err(|e| anyhow!("Failed to serialize payload: {}", e))?;

        self.conn.execute(
            "INSERT OR REPLACE INTO items (id, title, item_type, tags, created_at, updated_at, encrypted_payload)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)",
            params![
                item.id,
                item.title,
                item.item_type,
                tags_json,
                item.created_at.to_rfc3339(),
                item.updated_at.to_rfc3339(),
                payload_json,
            ],
        )
        .map_err(|e| anyhow!("Failed to save item: {}", e))?;

        Ok(())
    }

    /// Get all items
    pub fn get_items(&self) -> Result<Vec<VaultItem>> {
        let mut stmt = self.conn
            .prepare("SELECT id, title, item_type, tags, created_at, updated_at, encrypted_payload FROM items")
            .map_err(|e| anyhow!("Failed to prepare query: {}", e))?;

        let mut items = Vec::new();
        let mut rows = stmt.query([])
            .map_err(|e| anyhow!("Failed to query: {}", e))?;

        while let Some(row) = rows.next()
            .map_err(|e| anyhow!("Failed to read row: {}", e))?
        {
            let tags_str: String = row.get(3)?;
            let tags: Vec<String> = serde_json::from_str(&tags_str)
                .unwrap_or_default();

            let payload_str: String = row.get(6)?;
            let encrypted_payload = serde_json::from_str(&payload_str)
                .map_err(|e| anyhow!("Failed to deserialize payload: {}", e))?;

            items.push(VaultItem {
                id: row.get(0)?,
                title: row.get(1)?,
                item_type: row.get(2)?,
                tags,
                created_at: chrono::DateTime::parse_from_rfc3339(&row.get::<_, String>(4)?)
                    .map(|dt| dt.with_timezone(&Utc))
                    .unwrap_or_else(|_| Utc::now()),
                updated_at: chrono::DateTime::parse_from_rfc3339(&row.get::<_, String>(5)?)
                    .map(|dt| dt.with_timezone(&Utc))
                    .unwrap_or_else(|_| Utc::now()),
                encrypted_payload,
            });
        }

        Ok(items)
    }

    /// Delete an item by ID
    pub fn delete_item(&self, id: &str) -> Result<()> {
        self.conn
            .execute("DELETE FROM items WHERE id = ?1", params![id])
            .map_err(|e| anyhow!("Failed to delete item: {}", e))?;
        Ok(())
    }

    /// Count items
    pub fn count_items(&self) -> Result<usize> {
        let count: i64 = self.conn
            .query_row("SELECT COUNT(*) FROM items", [], |row| row.get(0))
            .map_err(|e| anyhow!("Failed to count items: {}", e))?;
        Ok(count as usize)
    }

    /// Count collections
    pub fn count_collections(&self) -> Result<usize> {
        let count: i64 = self.conn
            .query_row("SELECT COUNT(*) FROM collections", [], |row| row.get(0))
            .map_err(|e| anyhow!("Failed to count collections: {}", e))?;
        Ok(count as usize)
    }

    /// Search items by title (non-sensitive search)
    pub fn search_items(&self, query: &str) -> Result<Vec<VaultItem>> {
        let mut stmt = self.conn
            .prepare("SELECT id, title, item_type, tags, created_at, updated_at, encrypted_payload FROM items WHERE title LIKE ?1")
            .map_err(|e| anyhow!("Failed to prepare search: {}", e))?;

        let search_pattern = format!("%{}%", query);
        let mut items = Vec::new();
        let mut rows = stmt.query(params![search_pattern])
            .map_err(|e| anyhow!("Failed to execute search: {}", e))?;

        while let Some(row) = rows.next()
            .map_err(|e| anyhow!("Failed to read row: {}", e))?
        {
            let tags_str: String = row.get(3)?;
            let tags: Vec<String> = serde_json::from_str(&tags_str)
                .unwrap_or_default();

            let payload_str: String = row.get(6)?;
            let encrypted_payload = serde_json::from_str(&payload_str)
                .map_err(|e| anyhow!("Failed to deserialize payload: {}", e))?;

            items.push(VaultItem {
                id: row.get(0)?,
                title: row.get(1)?,
                item_type: row.get(2)?,
                tags,
                created_at: chrono::DateTime::parse_from_rfc3339(&row.get::<_, String>(4)?)
                    .map(|dt| dt.with_timezone(&Utc))
                    .unwrap_or_else(|_| Utc::now()),
                updated_at: chrono::DateTime::parse_from_rfc3339(&row.get::<_, String>(5)?)
                    .map(|dt| dt.with_timezone(&Utc))
                    .unwrap_or_else(|_| Utc::now()),
                encrypted_payload,
            });
        }

        Ok(items)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use tempfile::NamedTempFile;

    #[test]
    fn test_database_creation() {
        let tmp = NamedTempFile::new().unwrap();
        let db = VaultDatabase::open(tmp.path().to_str().unwrap()).unwrap();
        assert!(db.count_items().unwrap() == 0);
    }

    #[test]
    fn test_save_and_get_items() {
        let tmp = NamedTempFile::new().unwrap();
        let db = VaultDatabase::open(tmp.path().to_str().unwrap()).unwrap();

        let item = VaultItem::new(
            "Test Item",
            "secret",
            &["test".to_string()],
            "secret-data",
            "password123",
        )
        .unwrap();

        db.save_item(&item).unwrap();
        let items = db.get_items().unwrap();

        assert_eq!(items.len(), 1);
        assert_eq!(items[0].title, "Test Item");
    }

    #[test]
    fn test_delete_item() {
        let tmp = NamedTempFile::new().unwrap();
        let db = VaultDatabase::open(tmp.path().to_str().unwrap()).unwrap();

        let item = VaultItem::new(
            "To Delete",
            "note",
            &[],
            "content",
            "password123",
        )
        .unwrap();

        db.save_item(&item).unwrap();
        assert_eq!(db.count_items().unwrap(), 1);

        db.delete_item(&item.id).unwrap();
        assert_eq!(db.count_items().unwrap(), 0);
    }

    #[test]
    fn test_search_items() {
        let tmp = NamedTempFile::new().unwrap();
        let db = VaultDatabase::open(tmp.path().to_str().unwrap()).unwrap();

        let item1 = VaultItem::new("API Key", "secret", &[], "data", "password").unwrap();
        let item2 = VaultItem::new("Database Config", "note", &[], "data", "password").unwrap();

        db.save_item(&item1).unwrap();
        db.save_item(&item2).unwrap();

        let results = db.search_items("API").unwrap();
        assert_eq!(results.len(), 1);
        assert_eq!(results[0].title, "API Key");
    }

    #[test]
    fn test_vault_meta() {
        let tmp = NamedTempFile::new().unwrap();
        let db = VaultDatabase::open(tmp.path().to_str().unwrap()).unwrap();

        let meta = VaultMeta {
            id: "test-vault-id".to_string(),
            name: "My Test Vault".to_string(),
            created_at: Utc::now(),
            updated_at: Utc::now(),
            encryption_algorithm: "AES-256-GCM".to_string(),
            kdf: "Argon2id".to_string(),
        };

        db.save_vault_meta(&meta).unwrap();
        let retrieved = db.get_vault_meta().unwrap().unwrap();
        assert_eq!(retrieved.name, "My Test Vault");
    }
}
