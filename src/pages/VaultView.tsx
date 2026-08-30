import { useState } from 'react'
import {
  Plus, Search, Filter, FileText, Lock, Terminal, Key, Shield,
  Code, Eye, EyeOff, Copy, Trash2, Edit2, Check, X, Grid, List
} from 'lucide-react'
import { clsx } from 'clsx'
import type { VaultItem, ItemType } from '../types/vault'

const TYPE_CONFIG: Record<ItemType, { icon: typeof FileText; label: string; color: string; bgClass: string }> = {
  note: { icon: FileText, label: 'Note', color: 'text-blue-400', bgClass: 'bg-blue-500/15' },
  secret: { icon: Lock, label: 'Secret', color: 'text-amber-400', bgClass: 'bg-amber-500/15' },
  environment_variable: { icon: Terminal, label: 'Environment', color: 'text-green-400', bgClass: 'bg-green-500/15' },
  recovery_code: { icon: Key, label: 'Recovery Code', color: 'text-purple-400', bgClass: 'bg-purple-500/15' },
  project_credential: { icon: Shield, label: 'Credential', color: 'text-cyan-400', bgClass: 'bg-cyan-500/15' },
  secure_snippet: { icon: Code, label: 'Snippet', color: 'text-rose-400', bgClass: 'bg-rose-500/15' },
}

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

function AddItemModal({ onClose, onAdd }: { onClose: () => void; onAdd: (item: VaultItem) => void }) {
  const [title, setTitle] = useState('')
  const [type, setType] = useState<ItemType>('note')
  const [tags, setTags] = useState('')
  const [content, setContent] = useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const newItem: VaultItem = {
      id: Math.random().toString(36).substring(7),
      title,
      item_type: type,
      tags: tags.split(',').map(t => t.trim()).filter(Boolean),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      encrypted_payload: { salt: '', nonce: '', ciphertext: '', algorithm: 'AES-256-GCM', kdf: 'Argon2id', kdf_params: { m_cost: 65536, t_cost: 3, p_cost: 4 } },
    }
    onAdd(newItem)
  }

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 animate-fade-in" onClick={onClose}>
      <div className="bg-vault-surface border border-vault-border rounded-xl w-full max-w-lg p-6 animate-slide-in" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold">Add New Item</h2>
          <button onClick={onClose} className="text-vault-text-muted hover:text-vault-text"><X className="w-5 h-5" /></button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-medium text-vault-text-muted uppercase tracking-wider">Title</label>
            <input
              type="text" value={title} onChange={(e) => setTitle(e.target.value)}
              className="input-field w-full mt-1" placeholder="Item title" autoFocus required
            />
          </div>
          <div>
            <label className="text-xs font-medium text-vault-text-muted uppercase tracking-wider">Type</label>
            <select value={type} onChange={(e) => setType(e.target.value as ItemType)} className="input-field w-full mt-1">
              {(Object.keys(TYPE_CONFIG) as ItemType[]).map(t => (
                <option key={t} value={t}>{TYPE_CONFIG[t].label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-vault-text-muted uppercase tracking-wider">Tags (comma separated)</label>
            <input
              type="text" value={tags} onChange={(e) => setTags(e.target.value)}
              className="input-field w-full mt-1" placeholder="production, api, backup"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-vault-text-muted uppercase tracking-wider">Content (will be encrypted)</label>
            <textarea
              value={content} onChange={(e) => setContent(e.target.value)}
              className="input-field w-full mt-1 h-28 font-mono text-sm resize-none" placeholder="Secret content..."
            />
          </div>
          <div className="flex gap-3 justify-end pt-2">
            <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Add Item</button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default function VaultView({ password }: { password: string }) {
  const [items, setItems] = useState<VaultItem[]>(MOCK_ITEMS)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<ItemType | 'all'>('all')
  const [showAdd, setShowAdd] = useState(false)
  const [revealedIds, setRevealedIds] = useState<Set<string>>(new Set())
  const [copiedId, setCopiedId] = useState<string | null>(null)

  const filtered = items.filter(item => {
    const matchesSearch = item.title.toLowerCase().includes(search.toLowerCase())
    const matchesFilter = filter === 'all' || item.item_type === filter
    return matchesSearch && matchesFilter
  })

  const toggleReveal = (id: string) => {
    setRevealedIds(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const copyToClipboard = async (id: string) => {
    try {
      await navigator.clipboard.writeText('[encrypted content]')
      setCopiedId(id)
      setTimeout(() => setCopiedId(null), 2000)
      // Clear clipboard after 30 seconds
      setTimeout(() => navigator.clipboard.writeText(''), 30000)
    } catch {
      // Clipboard API may not be available
    }
  }

  const deleteItem = (id: string) => {
    setItems(prev => prev.filter(i => i.id !== id))
  }

  return (
    <div className="p-8 space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Vault</h1>
          <p className="text-sm text-vault-text-muted mt-1">{items.length} items stored</p>
        </div>
        <button onClick={() => setShowAdd(true)} className="btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4" />
          Add Item
        </button>
      </div>

      {/* Search & Filter */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-vault-text-dim" />
          <input
            type="text" value={search} onChange={(e) => setSearch(e.target.value)}
            className="input-field w-full pl-10" placeholder="Search items..."
          />
        </div>
        <select
          value={filter} onChange={(e) => setFilter(e.target.value as ItemType | 'all')}
          className="input-field"
        >
          <option value="all">All Types</option>
          {(Object.keys(TYPE_CONFIG) as ItemType[]).map(t => (
            <option key={t} value={t}>{TYPE_CONFIG[t].label}</option>
          ))}
        </select>
      </div>

      {/* Items Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((item) => {
          const config = TYPE_CONFIG[item.item_type]
          const Icon = config.icon
          const isRevealed = revealedIds.has(item.id)
          return (
            <div key={item.id} className="card-hover group">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className={`w-9 h-9 rounded-lg ${config.bgClass} flex items-center justify-center`}>
                    <Icon className={`w-4 h-4 ${config.color}`} />
                  </div>
                  <div>
                    <p className="font-medium text-sm">{item.title}</p>
                    <p className="text-xs text-vault-text-muted">{config.label}</p>
                  </div>
                </div>
              </div>

              {/* Tags */}
              {item.tags.length > 0 && (
                <div className="flex flex-wrap gap-1 mb-3">
                  {item.tags.map(tag => (
                    <span key={tag} className="text-[10px] px-1.5 py-0.5 rounded bg-vault-surface-hover text-vault-text-muted">
                      {tag}
                    </span>
                  ))}
                </div>
              )}

              {/* Encrypted content preview */}
              <div className="p-2 rounded-lg bg-vault-bg/50 mb-3">
                <p className="text-xs font-mono text-vault-text-dim">
                  {isRevealed ? '••• (decrypted content)' : '••••••••••••'}
                </p>
              </div>

              {/* Actions */}
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-vault-text-dim">
                  {new Date(item.updated_at).toLocaleDateString()}
                </span>
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => toggleReveal(item.id)} className="p-1.5 rounded-md hover:bg-vault-surface-hover text-vault-text-muted hover:text-vault-text transition-colors" title="Reveal">
                    {isRevealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                  <button onClick={() => copyToClipboard(item.id)} className="p-1.5 rounded-md hover:bg-vault-surface-hover text-vault-text-muted hover:text-vault-text transition-colors" title="Copy">
                    {copiedId === item.id ? <Check className="w-3.5 h-3.5 text-green-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                  <button onClick={() => deleteItem(item.id)} className="p-1.5 rounded-md hover:bg-red-500/10 text-vault-text-muted hover:text-red-400 transition-colors" title="Delete">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-16">
          <Search className="w-12 h-12 text-vault-text-dim mx-auto mb-4" />
          <p className="text-vault-text-muted">No items found</p>
        </div>
      )}

      {showAdd && (
        <AddItemModal
          onClose={() => setShowAdd(false)}
          onAdd={(item) => { setItems(prev => [item, ...prev]); setShowAdd(false) }}
        />
      )}
    </div>
  )
}
