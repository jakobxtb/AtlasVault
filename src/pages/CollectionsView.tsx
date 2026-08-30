import { useState } from 'react'
import { FolderOpen, Plus, FileText, Lock, Terminal, Key, Shield, Code, X } from 'lucide-react'
import type { ItemType } from '../types/vault'

interface Collection {
  id: string; name: string; description: string; icon: string; color: string; itemCount: number
}

const MOCK_COLLECTIONS: Collection[] = [
  { id: '1', name: 'Production Secrets', description: 'All production environment credentials', icon: '🔒', color: '#ef4444', itemCount: 4 },
  { id: '2', name: 'Development', description: 'Local dev configs and keys', icon: '🛠️', color: '#3b82f6', itemCount: 3 },
  { id: '3', name: 'Recovery Codes', description: 'Account recovery codes and backup keys', icon: '🔑', color: '#a855f7', itemCount: 2 },
  { id: '4', name: 'Infrastructure', description: 'Server configs and deployment notes', icon: '🏗️', color: '#f59e0b', itemCount: 5 },
  { id: '5', name: 'Personal', description: 'Personal notes and secure snippets', icon: '📝', color: '#22c55e', itemCount: 6 },
]

export default function CollectionsView() {
  const [collections, setCollections] = useState(MOCK_COLLECTIONS)
  const [showAdd, setShowAdd] = useState(false)
  const [newName, setNewName] = useState('')
  const [newDesc, setNewDesc] = useState('')

  const addCollection = () => {
    if (!newName.trim()) return
    setCollections(prev => [...prev, {
      id: Math.random().toString(36).substring(7),
      name: newName, description: newDesc, icon: '📁', color: '#6366f1', itemCount: 0
    }])
    setNewName(''); setNewDesc(''); setShowAdd(false)
  }

  return (
    <div className="p-8 space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Collections</h1>
          <p className="text-sm text-vault-text-muted mt-1">{collections.length} collections</p>
        </div>
        <button onClick={() => setShowAdd(true)} className="btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4" /> New Collection
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {collections.map(col => (
          <div key={col.id} className="card-hover group">
            <div className="flex items-start gap-3 mb-3">
              <span className="text-2xl">{col.icon}</span>
              <div className="flex-1">
                <h3 className="font-semibold">{col.name}</h3>
                <p className="text-xs text-vault-text-muted mt-0.5">{col.description}</p>
              </div>
            </div>
            <div className="flex items-center justify-between pt-3 border-t border-vault-border">
              <span className="text-xs text-vault-text-dim">{col.itemCount} items</span>
              <div className="w-16 h-1.5 rounded-full bg-vault-surface-hover overflow-hidden">
                <div className="h-full rounded-full" style={{ width: `${Math.min(col.itemCount * 15, 100)}%`, backgroundColor: col.color }} />
              </div>
            </div>
          </div>
        ))}
      </div>

      {showAdd && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 animate-fade-in" onClick={() => setShowAdd(false)}>
          <div className="bg-vault-surface border border-vault-border rounded-xl w-full max-w-md p-6 animate-slide-in" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-semibold">New Collection</h2>
              <button onClick={() => setShowAdd(false)} className="text-vault-text-muted hover:text-vault-text"><X className="w-5 h-5" /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="text-xs font-medium text-vault-text-muted uppercase tracking-wider">Name</label>
                <input type="text" value={newName} onChange={e => setNewName(e.target.value)} className="input-field w-full mt-1" placeholder="Collection name" autoFocus />
              </div>
              <div>
                <label className="text-xs font-medium text-vault-text-muted uppercase tracking-wider">Description</label>
                <input type="text" value={newDesc} onChange={e => setNewDesc(e.target.value)} className="input-field w-full mt-1" placeholder="Optional description" />
              </div>
              <div className="flex gap-3 justify-end pt-2">
                <button onClick={() => setShowAdd(false)} className="btn-secondary">Cancel</button>
                <button onClick={addCollection} className="btn-primary">Create</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
