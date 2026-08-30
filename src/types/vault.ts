// AtlasVault Type Definitions

export type ItemType = 'note' | 'secret' | 'environment_variable' | 'recovery_code' | 'project_credential' | 'secure_snippet';

export interface EncryptedPayload {
  salt: string;
  nonce: string;
  ciphertext: string;
  algorithm: string;
  kdf: string;
  kdf_params: {
    m_cost: number;
    t_cost: number;
    p_cost: number;
  };
}

export interface VaultItem {
  id: string;
  title: string;
  item_type: ItemType;
  tags: string[];
  created_at: string;
  updated_at: string;
  encrypted_payload: EncryptedPayload;
}

export interface VaultMeta {
  id: string;
  name: string;
  created_at: string;
  updated_at: string;
  encryption_algorithm: string;
  kdf: string;
}

export interface VaultState {
  is_unlocked: boolean;
  vault_id: string | null;
  vault_name: string | null;
  last_unlock: string | null;
  last_lock: string | null;
  auto_lock_duration_minutes: number;
  encryption_method: string;
  kdf_method: string;
  item_count: number;
  collection_count: number;
}

export interface Collection {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  created_at: string;
  updated_at: string;
}

export const ITEM_TYPE_LABELS: Record<ItemType, string> = {
  note: 'Note',
  secret: 'Secret',
  environment_variable: 'Environment Variable',
  recovery_code: 'Recovery Code',
  project_credential: 'Project Credential',
  secure_snippet: 'Secure Snippet',
};

export const ITEM_TYPE_ICONS: Record<ItemType, string> = {
  note: 'FileText',
  secret: 'Lock',
  environment_variable: 'Terminal',
  recovery_code: 'Key',
  project_credential: 'Shield',
  secure_snippet: 'Code',
};
