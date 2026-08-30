import { useState } from 'react'
import { Lock, Eye, EyeOff, Copy, Check, Plus, Shield, Trash2 } from 'lucide-react'

interface Secret {
  id: string; title: string; value: string; tags: string[]; updatedAt: string
}

const MOCK_SECRETS: Secret[] = [
  { id: '1', title: 'AWS Access Key ID', value: 'AKIA••••••••••••', tags: ['aws'], updatedAt: '2024-01-20' },
  { id: '2', title: 'AWS Secret Key', value: 'wJal••••••••••••', tags: ['aws'], updatedAt: '2024-01-20' },
  { id: '3', title: 'Stripe Secret Key', value: 'sk_live_••••••••', tags: ['stripe', 'payments'], updatedAt: '2024-01-18' },
  { id: '4', title: 'GitHub Personal Token', value: 'ghp_••••••••••••', tags: ['github', 'ci'], updatedAt: '2024-01-15' },
  { id: '5', title: 'SendGrid API Key', value: 'SG.••••••••••••', tags: ['email'], updatedAt: '2024-01-12' },
  { id: '6', title: 'PostgreSQL Password', value: '••••••••••••••••', tags: ['db', 'production'], updatedAt: '2024-01-10' },
]

export default function SecretsView({ password: _password }: { password: string }) {
  const [secrets] = useState(MOCK_SECRETS)
  const [revealedIds, setRevealedIds] = useState<Set<string>>(new Set())
  const [copiedId, setCopiedId] = useState<string | null>(null)

  const toggleReveal = (id: string) => {
    setRevealedIds(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id); else next.add(id)
      return next
    })
  }

  const handleCopy = async (id: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value)
      setCopiedId(id)
      setTimeout(() => setCopiedId(null), 2000)
      setTimeout(() => navigator.clipboard.writeText(''), 30000)
    } catch { /* noop */ }
  }

  return (
    <div className="p-8 space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Secrets</h1>
          <p className="text-sm text-vault-text-muted mt-1">{secrets.length} secrets stored securely</p>
        </div>
        <button className="btn-primary flex items-center gap-2"><Plus className="w-4 h-4" /> Add Secret</button>
      </div>

      <div className="flex items-center gap-2 p-3 rounded-lg bg-amber-500/10 border border-amber-500/20">
        <Shield className="w-4 h-4 text-amber-400 flex-shrink-0" />
        <p className="text-xs text-amber-300">Secrets are encrypted at rest. Values are only decrypted in memory when you reveal them.</p>
      </div>

      <div className="space-y-2">
        {secrets.map(secret => {
          const isRevealed = revealedIds.has(secret.id)
          return (
            <div key={secret.id} className="card flex items-center gap-4 group">
              <div className="w-10 h-10 rounded-lg bg-amber-500/15 flex items-center justify-center flex-shrink-0">
                <Lock className="w-5 h-5 text-amber-400" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm">{secret.title}</p>
                <div className="flex items-center gap-2 mt-1">
                  {secret.tags.map(tag => (
                    <span key={tag} className="text-[10px] px-1.5 py-0.5 rounded bg-vault-surface-hover text-vault-text-dim">{tag}</span>
                  ))}
                </div>
              </div>
              <div className="font-mono text-xs px-3 py-1.5 rounded-lg bg-vault-bg/50 text-vault-text-dim w-48 text-center select-all">
                {isRevealed ? secret.value : '••••••••••••••••'}
              </div>
              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <button onClick={() => toggleReveal(secret.id)} className="p-2 rounded-lg hover:bg-vault-surface-hover text-vault-text-muted hover:text-vault-text transition-colors" title="Reveal">
                  {isRevealed ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
                <button onClick={() => handleCopy(secret.id, secret.value)} className="p-2 rounded-lg hover:bg-vault-surface-hover text-vault-text-muted hover:text-vault-text transition-colors" title="Copy">
                  {copiedId === secret.id ? <Check className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4" />}
                </button>
                <button className="p-2 rounded-lg hover:bg-red-500/10 text-vault-text-muted hover:text-red-400 transition-colors" title="Delete">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
