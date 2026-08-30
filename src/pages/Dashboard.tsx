import { useState, useEffect } from 'react'
import {
  FileText, Lock, Terminal, Key, Shield, Code, Plus, Clock,
  ShieldCheck, AlertTriangle, Database, Activity
} from 'lucide-react'
import type { VaultState, VaultItem, ItemType } from '../types/vault'

const MOCK_ITEMS: VaultItem[] = [
  {
    id: '1', title: 'AWS Access Key', item_type: 'secret', tags: ['aws', 'production'],
    created_at: '2024-01-15T10:00:00Z', updated_at: '2024-01-20T14:30:00Z',
    encrypted_payload: { salt: '', nonce: '', ciphertext: '', algorithm: 'AES-256-GCM', kdf: 'Argon2id', kdf_params: { m_cost: 65536, t_cost: 3, p_cost: 4 } }
  },
  {
    id: '2', title: 'Database Connection', item_type: 'environment_variable', tags: ['db', 'production'],
    created_at: '2024-01-10T08:00:00Z', updated_at: '2024-01-18T12:00:00Z',
    encrypted_payload: { salt: '', nonce: '', ciphertext: '', algorithm: 'AES-256-GCM', kdf: 'Argon2id', kdf_params: { m_cost: 65536, t_cost: 3, p_cost: 4 } }
  },
  {
    id: '3', title: 'Recovery Codes - Email', item_type: 'recovery_code', tags: ['email', 'backup'],
    created_at: '2024-01-05T09:00:00Z', updated_at: '2024-01-12T16:00:00Z',
    encrypted_payload: { salt: '', nonce: '', ciphertext: '', algorithm: 'AES-256-GCM', kdf: 'Argon2id', kdf_params: { m_cost: 65536, t_cost: 3, p_cost: 4 } }
  },
  {
    id: '4', title: 'SSH Server Config', item_type: 'project_credential', tags: ['ssh', 'server'],
    created_at: '2024-01-08T11:00:00Z', updated_at: '2024-01-19T09:00:00Z',
    encrypted_payload: { salt: '', nonce: '', ciphertext: '', algorithm: 'AES-256-GCM', kdf: 'Argon2id', kdf_params: { m_cost: 65536, t_cost: 3, p_cost: 4 } }
  },
  {
    id: '5', title: 'API Rate Limit Config', item_type: 'note', tags: ['api', 'config'],
    created_at: '2024-01-12T13:00:00Z', updated_at: '2024-01-21T10:00:00Z',
    encrypted_payload: { salt: '', nonce: '', ciphertext: '', algorithm: 'AES-256-GCM', kdf: 'Argon2id', kdf_params: { m_cost: 65536, t_cost: 3, p_cost: 4 } }
  },
  {
    id: '6', title: 'Deployment Snippet', item_type: 'secure_snippet', tags: ['deploy', 'ci'],
    created_at: '2024-01-14T15:00:00Z', updated_at: '2024-01-22T11:00:00Z',
    encrypted_payload: { salt: '', nonce: '', ciphertext: '', algorithm: 'AES-256-GCM', kdf: 'Argon2id', kdf_params: { m_cost: 65536, t_cost: 3, p_cost: 4 } }
  },
]

const TYPE_CONFIG: Record<ItemType, { icon: typeof FileText; label: string; color: string; bgClass: string }> = {
  note: { icon: FileText, label: 'Note', color: 'text-blue-400', bgClass: 'bg-blue-500/15' },
  secret: { icon: Lock, label: 'Secret', color: 'text-amber-400', bgClass: 'bg-amber-500/15' },
  environment_variable: { icon: Terminal, label: 'Environment', color: 'text-green-400', bgClass: 'bg-green-500/15' },
  recovery_code: { icon: Key, label: 'Recovery Code', color: 'text-purple-400', bgClass: 'bg-purple-500/15' },
  project_credential: { icon: Shield, label: 'Credential', color: 'text-cyan-400', bgClass: 'bg-cyan-500/15' },
  secure_snippet: { icon: Code, label: 'Snippet', color: 'text-rose-400', bgClass: 'bg-rose-500/15' },
}

function StatCard({ icon: Icon, label, value, color }: { icon: typeof FileText; label: string; value: string | number; color: string }) {
  return (
    <div className="card flex items-center gap-4">
      <div className={`w-10 h-10 rounded-xl ${color} flex items-center justify-center`}>
        <Icon className="w-5 h-5 text-white" />
      </div>
      <div>
        <p className="text-2xl font-bold">{value}</p>
        <p className="text-xs text-vault-text-muted">{label}</p>
      </div>
    </div>
  )
}

export default function Dashboard({ vaultState }: { vaultState: VaultState }) {
  const [items] = useState<VaultItem[]>(MOCK_ITEMS)

  const typeCounts = items.reduce((acc, item) => {
    acc[item.item_type] = (acc[item.item_type] || 0) + 1
    return acc
  }, {} as Record<string, number>)

  return (
    <div className="p-8 space-y-8 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-sm text-vault-text-muted mt-1">
            {vaultState.vault_name || 'My Vault'} — Overview
          </p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={FileText} label="Total Items" value={items.length} color="bg-vault-accent" />
        <StatCard icon={Lock} label="Secrets" value={typeCounts['secret'] || 0} color="bg-amber-600" />
        <StatCard icon={ShieldCheck} label="Security" value="Strong" color="bg-green-600" />
        <StatCard icon={Clock} label="Auto-lock" value={`${vaultState.auto_lock_duration_minutes}m`} color="bg-purple-600" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Items */}
        <div className="lg:col-span-2 card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold">Recently Updated</h2>
            <Activity className="w-4 h-4 text-vault-text-muted" />
          </div>
          <div className="space-y-2">
            {items
              .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())
              .slice(0, 5)
              .map((item) => {
                const config = TYPE_CONFIG[item.item_type]
                const Icon = config.icon
                return (
                  <div key={item.id} className="flex items-center gap-3 p-3 rounded-lg hover:bg-vault-surface-hover transition-colors cursor-pointer">
                    <div className={`w-8 h-8 rounded-lg ${config.bgClass} flex items-center justify-center`}>
                      <Icon className={`w-4 h-4 ${config.color}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{item.title}</p>
                      <p className="text-xs text-vault-text-muted">
                        {config.label} · Updated {new Date(item.updated_at).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                )
              })}
          </div>
        </div>

        {/* Security Status */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold">Security Status</h2>
            <Shield className="w-4 h-4 text-vault-text-muted" />
          </div>
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 rounded-lg bg-green-500/10 border border-green-500/20">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-green-400" />
                <span className="text-sm">Vault Unlocked</span>
              </div>
              <span className="text-xs text-green-400 font-medium">Active</span>
            </div>
            <div className="flex items-center justify-between p-3 rounded-lg bg-vault-surface-hover">
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-vault-accent" />
                <span className="text-sm">Encryption</span>
              </div>
              <span className="text-xs text-vault-text-muted font-mono">AES-256-GCM</span>
            </div>
            <div className="flex items-center justify-between p-3 rounded-lg bg-vault-surface-hover">
              <div className="flex items-center gap-2">
                <Key className="w-4 h-4 text-vault-accent" />
                <span className="text-sm">KDF</span>
              </div>
              <span className="text-xs text-vault-text-muted font-mono">Argon2id</span>
            </div>
            <div className="flex items-center justify-between p-3 rounded-lg bg-vault-surface-hover">
              <div className="flex items-center gap-2">
                <Database className="w-4 h-4 text-vault-accent" />
                <span className="text-sm">Storage</span>
              </div>
              <span className="text-xs text-vault-text-muted">Local SQLite</span>
            </div>
          </div>
        </div>
      </div>

      {/* Item Types Breakdown */}
      <div className="card">
        <h2 className="font-semibold mb-4">Item Types</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {(Object.keys(TYPE_CONFIG) as ItemType[]).map((type) => {
            const config = TYPE_CONFIG[type]
            const Icon = config.icon
            const count = typeCounts[type] || 0
            return (
              <div key={type} className="p-3 rounded-xl bg-vault-surface-hover hover:bg-vault-border/30 transition-colors text-center cursor-pointer">
                <div className={`w-10 h-10 rounded-xl ${config.bgClass} flex items-center justify-center mx-auto mb-2`}>
                  <Icon className={`w-5 h-5 ${config.color}`} />
                </div>
                <p className="text-lg font-bold">{count}</p>
                <p className="text-xs text-vault-text-muted">{config.label}</p>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
