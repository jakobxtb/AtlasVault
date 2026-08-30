import { useState } from 'react'
import { Search, Eye, EyeOff, Copy, Check, FileText, Lock, Terminal, Key, Shield, Code } from 'lucide-react'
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
  { id: '1', title: 'AWS Access Key', item_type: 'secret', tags: ['aws', 'production'], created_at: '2024-01-15T10:00:00Z', updated_at: '2024-01-20T14:30:00Z', encrypted_payload: { salt: '', nonce: '', ciphertext: '', algorithm: 'AES-256-GCM', kdf: 'Argon2id', kdf_params: { m_cost: 65536, t_cost: 3, p_cost: 4 } } },
  { id: '2', title: 'Database Connection', item_type: 'environment_variable', tags: ['db', 'production'], created_at: '2024-01-10T08:00:00Z', updated_at: '2024-01-18T12:00:00Z', encrypted_payload: { salt: '', nonce: '', ciphertext: '', algorithm: 'AES-256-GCM', kdf: 'Argon2id', kdf_params: { m_cost: 65536, t_cost: 3, p_cost: 4 } } },
  { id: '3', title: 'Recovery Codes - Email', item_type: 'recovery_code', tags: ['email', 'backup'], created_at: '2024-01-05T09:00:00Z', updated_at: '2024-01-12T16:00:00Z', encrypted_payload: { salt: '', nonce: '', ciphertext: '', algorithm: 'AES-256-GCM', kdf: 'Argon2id', kdf_params: { m_cost: 65536, t_cost: 3, p_cost: 4 } } },
  { id: '4', title: 'SSH Server Config', item_type: 'project_credential', tags: ['ssh', 'server'], created_at: '2024-01-08T11:00:00Z', updated_at: '2024-01-19T09:00:00Z', encrypted_payload: { salt: '', nonce: '', ciphertext: '', algorithm: 'AES-256-GCM', kdf: 'Argon2id', kdf_params: { m_cost: 65536, t_cost: 3, p_cost: 4 } } },
  { id: '5', title: 'API Rate Limit Config', item_type: 'note', tags: ['api', 'config'], created_at: '2024-01-12T13:00:00Z', updated_at: '2024-01-21T10:00:00Z', encrypted_payload: { salt: '', nonce: '', ciphertext: '', algorithm: 'AES-256-GCM', kdf: 'Argon2id', kdf_params: { m_cost: 65536, t_cost: 3, p_cost: 4 } } },
  { id: '6', title: 'Deployment Snippet', item_type: 'secure_snippet', tags: ['deploy', 'ci'], created_at: '2024-01-14T15:00:00Z', updated_at: '2024-01-22T11:00:00Z', encrypted_payload: { salt: '', nonce: '', ciphertext: '', algorithm: 'AES-256-GCM', kdf: 'Argon2id', kdf_params: { m_cost: 65536, t_cost: 3, p_cost: 4 } } },
]

export default function SearchView({ password: _password }: { password: string }) {
  const [query, setQuery] = useState('')
  const [revealedIds, setRevealedIds] = useState<Set<string>>(new Set())
  const [copiedId, setCopiedId] = useState<string | null>(null)

  const results = query.length > 0
    ? MOCK_ITEMS.filter(item =>
        item.title.toLowerCase().includes(query.toLowerCase()) ||
        item.tags.some(t => t.toLowerCase().includes(query.toLowerCase()))
      )
    : []

  const toggleReveal = (id: string) => {
    setRevealedIds(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const handleCopy = async (id: string) => {
    try {
      await navigator.clipboard.writeText('[decrypted content]')
      setCopiedId(id)
      setTimeout(() => setCopiedId(null), 2000)
      setTimeout(() => navigator.clipboard.writeText(''), 30000)
    } catch { /* noop */ }
  }

  return (
    <div className="p-8 space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold">Search</h1>
        <p className="text-sm text-vault-text-muted mt-1">Search titles and tags only — content stays encrypted</p>
      </div>

      <div className="relative max-w-xl">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-vault-text-dim" />
        <input
          type="text" value={query} onChange={(e) => setQuery(e.target.value)}
          className="input-field w-full pl-11 py-3 text-lg" placeholder="Search vault items..." autoFocus
        />
      </div>

      {query.length > 0 && (
        <p className="text-sm text-vault-text-muted">{results.length} result{results.length !== 1 ? 's' : ''} found</p>
      )}

      <div className="space-y-3">
        {results.map(item => {
          const config = TYPE_CONFIG[item.item_type]
          const Icon = config.icon
          const isRevealed = revealedIds.has(item.id)
          return (
            <div key={item.id} className="card-hover flex items-center gap-4">
              <div className={`w-10 h-10 rounded-lg ${config.bgClass} flex items-center justify-center flex-shrink-0`}>
                <Icon className={`w-5 h-5 ${config.color}`} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium">{item.title}</p>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-xs text-vault-text-muted">{config.label}</span>
                  <span className="text-vault-text-dim">·</span>
                  <div className="flex gap-1">
                    {item.tags.map(tag => (
                      <span key={tag} className="text-[10px] px-1.5 py-0.5 rounded bg-vault-surface-hover text-vault-text-dim">{tag}</span>
                    ))}
                  </div>
                </div>
              </div>
              <div className="p-2 rounded-lg bg-vault-bg/50 font-mono text-xs text-vault-text-dim w-32 text-center">
                {isRevealed ? '••• decrypted' : '••••••••'}
              </div>
              <div className="flex items-center gap-1">
                <button onClick={() => toggleReveal(item.id)} className="p-2 rounded-lg hover:bg-vault-surface-hover text-vault-text-muted hover:text-vault-text transition-colors">
                  {isRevealed ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
                <button onClick={() => handleCopy(item.id)} className="p-2 rounded-lg hover:bg-vault-surface-hover text-vault-text-muted hover:text-vault-text transition-colors">
                  {copiedId === item.id ? <Check className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
            </div>
          )
        })}
      </div>

      {query.length > 0 && results.length === 0 && (
        <div className="text-center py-12">
          <Search className="w-12 h-12 text-vault-text-dim mx-auto mb-3" />
          <p className="text-vault-text-muted">No items match your search</p>
          <p className="text-xs text-vault-text-dim mt-1">Search matches against titles and tags only</p>
        </div>
      )}

      {query.length === 0 && (
        <div className="text-center py-16">
          <Search className="w-16 h-16 text-vault-border mx-auto mb-4" />
          <p className="text-vault-text-muted text-lg">Type to search your vault</p>
          <p className="text-xs text-vault-text-dim mt-2 max-w-sm mx-auto">
            Search is performed locally in memory. Sensitive content is never indexed.
            Only titles and tags are searchable without decryption.
          </p>
        </div>
      )}
    </div>
  )
}
