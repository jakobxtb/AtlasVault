// AtlasVault CLI
//
// Command-line interface for vault operations.
// The CLI does NOT print secrets - only status and metadata.

use clap::{Parser, Subcommand};
use anyhow::{Result, anyhow};
use std::path::Path;

#[derive(Parser)]
#[command(
    name = "atlasvault",
    about = "Local-first encrypted knowledge and secrets workspace",
    version,
    long_about = "AtlasVault: Your data. Your machine. Your keys.\n\nA secure local vault for storing notes, secrets, environment variables, and credentials."
)]
struct Cli {
    #[command(subcommand)]
    command: Commands,
}

#[derive(Subcommand)]
enum Commands {
    /// Initialize a new vault
    Init {
        /// Vault name
        #[arg(short, long, default_value = "My Vault")]
        name: String,

        /// Database path
        #[arg(short, long)]
        path: Option<String>,
    },

    /// Lock the vault
    Lock {
        /// Database path
        #[arg(short, long)]
        path: Option<String>,
    },

    /// Show vault status
    Status {
        /// Database path
        #[arg(short, long)]
        path: Option<String>,
    },

    /// Export encrypted backup
    Export {
        /// Output file path
        #[arg(short, long)]
        output: String,

        /// Database path
        #[arg(short, long)]
        path: Option<String>,
    },

    /// Import encrypted backup
    Import {
        /// Backup file path
        #[arg(short, long)]
        backup: String,
    },

    /// List items (titles only, no secrets)
    List {
        /// Filter by item type
        #[arg(short, long)]
        item_type: Option<String>,

        /// Database path
        #[arg(short, long)]
        path: Option<String>,
    },

    /// Add a note (non-secret)
    AddNote {
        /// Note title
        #[arg(short, long)]
        title: String,

        /// Note content
        #[arg(short, long)]
        content: String,
    },
}

fn get_db_path(path_arg: Option<String>) -> String {
    path_arg.unwrap_or_else(crate::db::default_db_path)
}

pub fn run() {
    let cli = Cli::parse();

    let result = match cli.command {
        Commands::Init { name, path } => cmd_init(&name, path),
        Commands::Lock { path } => cmd_lock(path),
        Commands::Status { path } => cmd_status(path),
        Commands::Export { output, path } => cmd_export(&output, path),
        Commands::Import { backup } => cmd_import(&backup),
        Commands::List { item_type, path } => cmd_list(item_type.as_deref(), path),
        Commands::AddNote { title, content } => cmd_add_note(&title, &content),
    };

    if let Err(e) = result {
        eprintln!("Error: {}", e);
        std::process::exit(1);
    }
}

fn cmd_init(name: &str, path: Option<String>) -> Result<()> {
    let db_path = get_db_path(path);

    if Path::new(&db_path).exists() {
        return Err(anyhow!("Vault already exists at {}", db_path));
    }

    // Create vault with password prompt
    println!("Creating new vault: {}", name);
    println!("Please set a vault password (min 8 characters):");

    let mut password = String::new();
    std::io::stdin().read_line(&mut password)
        .map_err(|e| anyhow!("Failed to read password: {}", e))?;
    let password = password.trim().to_string();

    if password.len() < 8 {
        return Err(anyhow!("Password must be at least 8 characters"));
    }

    let db = crate::db::VaultDatabase::open(&db_path)?;
    let vault = crate::vault::Vault::new(&password)?;

    db.save_vault_meta(&vault.meta)?;

    println!("✓ Vault created successfully at {}", db_path);
    println!("  ID: {}", vault.id);
    println!("  Encryption: {}", vault.meta.encryption_algorithm);
    println!("  KDF: {}", vault.meta.kdf);

    Ok(())
}

fn cmd_lock(_path: Option<String>) -> Result<()> {
    println!("Vault locked.");
    println!("Note: This CLI command is for demonstration. In the desktop app, lock state is managed by the application.");
    Ok(())
}

fn cmd_status(path: Option<String>) -> Result<()> {
    let db_path = get_db_path(path);

    if !Path::new(&db_path).exists() {
        println!("Status: No vault found");
        println!("Run 'atlasvault init' to create a new vault.");
        return Ok(());
    }

    let db = crate::db::VaultDatabase::open(&db_path)?;
    let meta = db.get_vault_meta()?;
    let item_count = db.count_items()?;
    let collection_count = db.count_collections()?;

    println!("Vault Status");
    println!("═══════════════════════════════════════");
    if let Some(meta) = meta {
        println!("  Name:           {}", meta.name);
        println!("  ID:             {}", meta.id);
        println!("  Created:        {}", meta.created_at.format("%Y-%m-%d %H:%M:%S UTC"));
        println!("  Encryption:     {}", meta.encryption_algorithm);
        println!("  KDF:            {}", meta.kdf);
    } else {
        println!("  Status:         Vault exists but has no metadata");
    }
    println!("  Items:          {}", item_count);
    println!("  Collections:    {}", collection_count);
    println!("  Database:       {}", db_path);
    println!("═══════════════════════════════════════");

    Ok(())
}

fn cmd_export(output: &str, path: Option<String>) -> Result<()> {
    let db_path = get_db_path(path);

    if !Path::new(&db_path).exists() {
        return Err(anyhow!("No vault found at {}", db_path));
    }

    println!("Exporting vault to {}...", output);
    println!("Please enter your vault password:");

    let mut password = String::new();
    std::io::stdin().read_line(&mut password)
        .map_err(|e| anyhow!("Failed to read password: {}", e))?;
    let password = password.trim().to_string();

    crate::vault::VaultExport::export(&password, &db_path, output)?;

    println!("✓ Vault exported to {}", output);
    Ok(())
}

fn cmd_import(backup: &str) -> Result<()> {
    println!("Importing vault from {}...", backup);
    println!("Please enter the backup password:");

    let mut password = String::new();
    std::io::stdin().read_line(&mut password)
        .map_err(|e| anyhow!("Failed to read password: {}", e))?;
    let password = password.trim().to_string();

    let db_path = crate::vault::VaultExport::import(&password, backup)?;

    println!("✓ Vault imported successfully to {}", db_path);
    Ok(())
}

fn cmd_list(item_type: Option<&str>, path: Option<String>) -> Result<()> {
    let db_path = get_db_path(path);

    if !Path::new(&db_path).exists() {
        return Err(anyhow!("No vault found at {}", db_path));
    }

    let db = crate::db::VaultDatabase::open(&db_path)?;
    let items = db.get_items()?;

    let filtered: Vec<_> = if let Some(t) = item_type {
        items.into_iter().filter(|i| i.item_type == t).collect()
    } else {
        items.into_iter().collect()
    };

    if filtered.is_empty() {
        println!("No items found.");
        return Ok(());
    }

    println!("Items (titles only):");
    println!("═══════════════════════════════════════");
    for item in &filtered {
        println!("  [{:<20}] {}", item.item_type, item.title);
    }
    println!("═══════════════════════════════════════");
    println!("Total: {} items", filtered.len());

    Ok(())
}

fn cmd_add_note(title: &str, content: &str) -> Result<()> {
    println!("Adding note '{}'...", title);
    println!("Please enter your vault password:");

    let mut password = String::new();
    std::io::stdin().read_line(&mut password)
        .map_err(|e| anyhow!("Failed to read password: {}", e))?;
    let password = password.trim().to_string();

    let db_path = crate::db::default_db_path();
    let db = crate::db::VaultDatabase::open(&db_path)?;

    let item = crate::vault::VaultItem::new(
        title,
        "note",
        &[],
        content,
        &password,
    )?;

    db.save_item(&item)?;

    println!("✓ Note added successfully (ID: {})", item.id);
    Ok(())
}
