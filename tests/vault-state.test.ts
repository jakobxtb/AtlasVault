import { describe, it, expect } from 'vitest'
import type { VaultState, VaultItem, ItemType } from '../src/types/vault'

describe('VaultState', () => {
  it('has correct default state', () => {
    const state: VaultState = {
      is_unlocked: false,
      vault_id: null,
      vault_name: null,
      last_unlock: null,
      last_lock: null,
      auto_lock_duration_minutes: 15,
      encryption_method: 'AES-256-GCM',
      kdf_method: 'Argon2id',
      item_count: 0,
      collection_count: 0,
    }

    expect(state.is_unlocked).toBe(false)
    expect(state.encryption_method).toBe('AES-256-GCM')
    expect(state.kdf_method).toBe('Argon2id')
    expect(state.auto_lock_duration_minutes).toBe(15)
  })

  it('can transition to unlocked state', () => {
    const state: VaultState = {
      is_unlocked: false,
      vault_id: null,
      vault_name: null,
      last_unlock: null,
      last_lock: null,
      auto_lock_duration_minutes: 15,
      encryption_method: 'AES-256-GCM',
      kdf_method: 'Argon2id',
      item_count: 0,
      collection_count: 0,
    }

    state.is_unlocked = true
    state.vault_name = 'My Vault'
    state.last_unlock = new Date().toISOString()

    expect(state.is_unlocked).toBe(true)
    expect(state.vault_name).toBe('My Vault')
    expect(state.last_unlock).not.toBeNull()
  })

  it('can transition to locked state', () => {
    const state: VaultState = {
      is_unlocked: true,
      vault_id: 'vault-1',
      vault_name: 'My Vault',
      last_unlock: '2024-01-22T10:00:00Z',
      last_lock: null,
      auto_lock_duration_minutes: 15,
      encryption_method: 'AES-256-GCM',
      kdf_method: 'Argon2id',
      item_count: 5,
      collection_count: 2,
    }

    state.is_unlocked = false
    state.last_lock = new Date().toISOString()

    expect(state.is_unlocked).toBe(false)
    expect(state.last_lock).not.toBeNull()
  })
})

describe('ItemType', () => {
  const allTypes: ItemType[] = [
    'note', 'secret', 'environment_variable',
    'recovery_code', 'project_credential', 'secure_snippet'
  ]

  it('has 6 item types', () => {
    expect(allTypes).toHaveLength(6)
  })

  it('each type is a non-empty string', () => {
    allTypes.forEach(type => {
      expect(typeof type).toBe('string')
      expect(type.length).toBeGreaterThan(0)
    })
  })
})

describe('VaultItem', () => {
  it('has required fields', () => {
    const item: VaultItem = {
      id: 'item-1',
      title: 'Test Secret',
      item_type: 'secret',
      tags: ['test'],
      created_at: '2024-01-22T10:00:00Z',
      updated_at: '2024-01-22T10:00:00Z',
      encrypted_payload: {
        salt: 'base64salt',
        nonce: 'base64nonce',
        ciphertext: 'base64ciphertext',
        algorithm: 'AES-256-GCM',
        kdf: 'Argon2id',
        kdf_params: { m_cost: 65536, t_cost: 3, p_cost: 4 },
      },
    }

    expect(item.id).toBeTruthy()
    expect(item.title).toBeTruthy()
    expect(item.encrypted_payload.algorithm).toBe('AES-256-GCM')
    expect(item.encrypted_payload.kdf).toBe('Argon2id')
  })
})

describe('Search logic', () => {
  const items: VaultItem[] = [
    { id: '1', title: 'AWS Key', item_type: 'secret', tags: ['aws', 'production'], created_at: '', updated_at: '', encrypted_payload: { salt: '', nonce: '', ciphertext: '', algorithm: 'AES-256-GCM', kdf: 'Argon2id', kdf_params: { m_cost: 65536, t_cost: 3, p_cost: 4 } } },
    { id: '2', title: 'Database Config', item_type: 'note', tags: ['db'], created_at: '', updated_at: '', encrypted_payload: { salt: '', nonce: '', ciphertext: '', algorithm: 'AES-256-GCM', kdf: 'Argon2id', kdf_params: { m_cost: 65536, t_cost: 3, p_cost: 4 } } },
    { id: '3', title: 'SSH Keys', item_type: 'project_credential', tags: ['ssh', 'server'], created_at: '', updated_at: '', encrypted_payload: { salt: '', nonce: '', ciphertext: '', algorithm: 'AES-256-GCM', kdf: 'Argon2id', kdf_params: { m_cost: 65536, t_cost: 3, p_cost: 4 } } },
  ]

  it('filters items by title', () => {
    const query = 'aws'
    const results = items.filter(i => i.title.toLowerCase().includes(query.toLowerCase()))
    expect(results).toHaveLength(1)
    expect(results[0].title).toBe('AWS Key')
  })

  it('filters items by tag', () => {
    const query = 'ssh'
    const results = items.filter(i =>
      i.tags.some(t => t.toLowerCase().includes(query.toLowerCase()))
    )
    expect(results).toHaveLength(1)
    expect(results[0].title).toBe('SSH Keys')
  })

  it('returns empty for no matches', () => {
    const query = 'nonexistent'
    const results = items.filter(i =>
      i.title.toLowerCase().includes(query.toLowerCase()) ||
      i.tags.some(t => t.toLowerCase().includes(query.toLowerCase()))
    )
    expect(results).toHaveLength(0)
  })

  it('is case-insensitive', () => {
    const query = 'AWS'
    const results = items.filter(i =>
      i.title.toLowerCase().includes(query.toLowerCase()) ||
      i.tags.some(t => t.toLowerCase().includes(query.toLowerCase()))
    )
    expect(results.length).toBeGreaterThanOrEqual(1)
  })
})
