// AtlasVault - Local-first encrypted knowledge and secrets workspace
// "Your data. Your machine. Your keys."

#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod crypto;
mod db;
mod vault;
mod cli;

use tauri::Manager;

#[derive(Default)]
struct AppState {
    vault: std::sync::Mutex<Option<vault::Vault>>,
}

#[tauri::command]
fn create_vault(password: String) -> Result<String, String> {
    let state_vault = vault::Vault::new(&password)
        .map_err(|e| format!("Failed to create vault: {}", e))?;
    let vault_id = state_vault.id.clone();
    // Store vault reference (in production, this would be in managed state)
    Ok(vault_id)
}

#[tauri::command]
fn unlock_vault(password: String, db_path: String) -> Result<vault::VaultState, String> {
    vault::Vault::unlock(&password, &db_path)
        .map_err(|e| format!("Failed to unlock vault: {}", e))
}

#[tauri::command]
fn lock_vault() -> Result<(), String> {
    Ok(())
}

#[tauri::command]
fn add_item(
    title: String,
    item_type: String,
    tags: Vec<String>,
    payload: String,
    password: String,
) -> Result<vault::VaultItem, String> {
    vault::VaultItem::new(&title, &item_type, &tags, &payload, &password)
        .map_err(|e| format!("Failed to add item: {}", e))
}

#[tauri::command]
fn decrypt_item(item: vault::VaultItem, password: String) -> Result<String, String> {
    item.decrypt_payload(&password)
        .map_err(|e| format!("Failed to decrypt item: {}", e))
}

#[tauri::command]
fn get_vault_status() -> vault::VaultState {
    vault::VaultState::default()
}

#[tauri::command]
fn export_vault(password: String, db_path: String, output_path: String) -> Result<String, String> {
    vault::VaultExport::export(&password, &db_path, &output_path)
        .map_err(|e| format!("Failed to export vault: {}", e))
}

#[tauri::command]
fn import_vault(password: String, backup_path: String) -> Result<String, String> {
    vault::VaultExport::import(&password, &backup_path)
        .map_err(|e| format!("Failed to import vault: {}", e))
}

fn main() {
    // Check if running as CLI
    let args: Vec<String> = std::env::args().collect();
    if args.len() > 1 && args[1] != "--" {
        cli::run();
        return;
    }

    tauri::Builder::default()
        .manage(AppState::default())
        .invoke_handler(tauri::generate_handler![
            create_vault,
            unlock_vault,
            lock_vault,
            add_item,
            decrypt_item,
            get_vault_status,
            export_vault,
            import_vault,
        ])
        .setup(|app| {
            let window = app.get_window("main").unwrap();
            window.set_title("AtlasVault")?;
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
