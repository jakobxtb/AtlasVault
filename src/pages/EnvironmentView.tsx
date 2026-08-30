import { useState } from 'react'
import { Terminal, Eye, EyeOff, Copy, Check, Plus, Trash2 } from 'lucide-react'

interface EnvVar { id: string; key: string; value: string; category: string; updatedAt: string }

const MOCK_ENV: EnvVar[] = [
  { id: '1', key: 'DATABASE_URL', value: 'postgresql://user:•••@host:5432/db', category: 'Production', updatedAt: '2024-01-20' },
  { id: '2', key: 'REDIS_URL', value: 'redis://:•••@host:6379', category: 'Production', updatedAt: '2024-01-19' },
  { id: '3', key: 'SMTP_PASSWORD', value: '••••••••••••', category: 'Email', updatedAt: '2024-01-18' },
  { id: '4', key: 'JWT_SECRET', value: '••••••••••••••••', category: 'Auth', updatedAt: '2024-01-15' },
  { id: '5', key: 'API_KEY', value: 'sk-••••••••••••', category: 'External', updatedAt: '2024-01-12' },
  { id: '6', key: 'ENCRYPTION_KEY', value: '••••••••••••••••••••', category: 'Security', updatedAt: '2024-01-10' },
  { id: '7', key: 'NODE_ENV', value: 'production', category: 'General', updatedAt: '2024-01-08' },
  { id: '8', key: 'PORT', value: '8080', category: 'General', updatedAt: '2024-01-05' },
]

export default function EnvironmentView({ password: _password }: { password: string }) {
  const [envVars] = useState(MOCK_ENV)
  const [revealedIds, setRevealedIds] = useState<Set<string>>(new Set())
  const [copiedId, setCopiedId] = useState<string | null>(null)

  const toggleReveal = (id: string) => {
    setRevealedIds(prev => { const n = new Set(prev); if (n.has(id)) n.delete(id); else n.add(id); return n })
  }

  const handleCopy = async (id: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value)
      setCopiedId(id); setTimeout(() => setCopiedId(null), 2000)
      setTimeout(() => navigator.clipboard.writeText(''), 30000)
    } catch { /* noop */ }
  }

  const grouped = envVars.reduce((acc, v) => {
    (acc[v.category] = acc[v.category] || []).push(v); return acc
  }, {} as Record<string, EnvVar[]>)

  return (
    <div className="p-8 space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Environment Variables</h1>
          <p className="text-sm text-vault-text-muted mt-1">{envVars.length} variables across {Object.keys(grouped).length} categories</p>
        </div>
        <button className="btn-primary flex items-center gap-2"><Plus className="w-4 h-4" /> Add Variable</button>
      </div>

      {Object.entries(grouped).map(([category, vars]) => (
        <div key={category}>
          <h2 className="text-sm font-semibold text-vault-text-muted uppercase tracking-wider mb-3">{category}</h2>
          <div className="space-y-1">
            {vars.map(v => {
              const isRevealed = revealedIds.has(v.id)
              return (
                <div key={v.id} className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-vault-surface-hover transition-colors group">
                  <Terminal className="w-4 h-4 text-green-400 flex-shrink-0" />
                  <span className="font-mono text-sm font-medium text-green-300 w-40 truncate">{v.key}</span>
                  <span className="text-vault-text-dim">=</span>
                  <span className="font-mono text-xs text-vault-text-dim flex-1 truncate">
                    {isRevealed ? v.value : '••••••••••••••••'}
                  </span>
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => toggleReveal(v.id)} className="p-1.5 rounded-md hover:bg-vault-surface text-vault-text-muted hover:text-vault-text transition-colors">
                      {isRevealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                    <button onClick={() => handleCopy(v.id, v.value)} className="p-1.5 rounded-md hover:bg-vault-surface text-vault-text-muted hover:text-vault-text transition-colors">
                      {copiedId === v.id ? <Check className="w-3.5 h-3.5 text-green-400" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                    <button className="p-1.5 rounded-md hover:bg-red-500/10 text-vault-text-muted hover:text-red-400 transition-colors">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      ))}
    </div>
  )
}
