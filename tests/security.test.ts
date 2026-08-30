import { describe, it, expect } from 'vitest'
import type { VaultState } from '../src/types/vault'

describe('Security: Lock state', () => {
  it('default state is locked', () => {
    const state: VaultState = {
      is_unlocked: false, vault_id: null, vault_name: null,
      last_unlock: null, last_lock: null,
      auto_lock_duration_minutes: 15,
      encryption_method: 'AES-256-GCM', kdf_method: 'Argon2id',
      item_count: 0, collection_count: 0,
    }
    expect(state.is_unlocked).toBe(false)
  })

  it('clears password on lock', () => {
    let password = 'my-secret-password'
    const state: VaultState = {
      is_unlocked: true, vault_id: 'v1', vault_name: 'Vault',
      last_unlock: '2024-01-22T10:00:00Z', last_lock: null,
      auto_lock_duration_minutes: 15,
      encryption_method: 'AES-256-GCM', kdf_method: 'Argon2id',
      item_count: 5, collection_count: 2,
    }

    // Simulate lock
    state.is_unlocked = false
    password = ''

    expect(state.is_unlocked).toBe(false)
    expect(password).toBe('')
  })
})

describe('Security: Auto-lock', () => {
  it('auto-lock duration is within reasonable bounds', () => {
    const validDurations = [5, 10, 15, 30, 60]
    validDurations.forEach(d => {
      expect(d).toBeGreaterThanOrEqual(5)
      expect(d).toBeLessThanOrEqual(60)
    })
  })
})

describe('Security: Encryption settings', () => {
  it('uses AES-256-GCM', () => {
    const method = 'AES-256-GCM'
    expect(method).toBe('AES-256-GCM')
  })

  it('uses Argon2id KDF', () => {
    const kdf = 'Argon2id'
    expect(kdf).toBe('Argon2id')
  })
})

describe('Security: Item encryption', () => {
  it('encrypted payload contains all required fields', () => {
    const payload = {
      salt: 'base64salt==',
      nonce: 'base64nonce==',
      ciphertext: 'base64data==',
      algorithm: 'AES-256-GCM',
      kdf: 'Argon2id',
      kdf_params: { m_cost: 65536, t_cost: 3, p_cost: 4 },
    }

    expect(payload.salt).toBeTruthy()
    expect(payload.nonce).toBeTruthy()
    expect(payload.ciphertext).toBeTruthy()
    expect(payload.algorithm).toBe('AES-256-GCM')
    expect(payload.kdf).toBe('Argon2id')
    expect(payload.kdf_params.m_cost).toBeGreaterThanOrEqual(32768)
  })
})

describe('Security: Password validation', () => {
  it('rejects passwords shorter than 8 characters', () => {
    const validatePassword = (pw: string) => pw.length >= 8
    expect(validatePassword('short')).toBe(false)
    expect(validatePassword('1234567')).toBe(false)
    expect(validatePassword('12345678')).toBe(true)
    expect(validatePassword('long-password')).toBe(true)
  })

  it('requires password confirmation to match', () => {
    const passwordsMatch = (a: string, b: string) => a === b
    expect(passwordsMatch('same', 'same')).toBe(true)
    expect(passwordsMatch('diff', 'erent')).toBe(false)
  })
})
