import { Clock, Lock, Unlock, Plus, Edit2, Trash2, Eye, Download, Upload } from 'lucide-react'

interface ActivityEntry {
  id: string; action: string; detail: string; timestamp: string; icon: typeof Clock
}

const MOCK_ACTIVITY: ActivityEntry[] = [
  { id: '1', action: 'Vault Unlocked', detail: 'Successful authentication', timestamp: '2024-01-22T11:00:00Z', icon: Unlock },
  { id: '2', action: 'Item Updated', detail: 'AWS Access Key', timestamp: '2024-01-22T10:30:00Z', icon: Edit2 },
  { id: '3', action: 'Secret Revealed', detail: 'Stripe Secret Key', timestamp: '2024-01-22T10:15:00Z', icon: Eye },
  { id: '4', action: 'Item Created', detail: 'Deployment Snippet', timestamp: '2024-01-22T09:00:00Z', icon: Plus },
  { id: '5', action: 'Vault Locked', detail: 'Manual lock', timestamp: '2024-01-21T18:00:00Z', icon: Lock },
  { id: '6', action: 'Vault Exported', detail: 'Backup to external drive', timestamp: '2024-01-21T17:30:00Z', icon: Download },
  { id: '7', action: 'Vault Imported', detail: 'Restored from backup', timestamp: '2024-01-21T16:00:00Z', icon: Upload },
  { id: '8', action: 'Item Deleted', detail: 'Old API Key (expired)', timestamp: '2024-01-21T15:00:00Z', icon: Trash2 },
  { id: '9', action: 'Vault Unlocked', detail: 'Successful authentication', timestamp: '2024-01-21T09:00:00Z', icon: Unlock },
  { id: '10', action: 'Item Created', detail: 'SSH Server Config', timestamp: '2024-01-20T14:00:00Z', icon: Plus },
]

const ACTION_COLORS: Record<string, string> = {
  'Vault Unlocked': 'text-green-400 bg-green-500/15',
  'Vault Locked': 'text-amber-400 bg-amber-500/15',
  'Item Created': 'text-blue-400 bg-blue-500/15',
  'Item Updated': 'text-cyan-400 bg-cyan-500/15',
  'Item Deleted': 'text-red-400 bg-red-500/15',
  'Secret Revealed': 'text-purple-400 bg-purple-500/15',
  'Vault Exported': 'text-green-400 bg-green-500/15',
  'Vault Imported': 'text-blue-400 bg-blue-500/15',
}

export default function ActivityView() {
  return (
    <div className="p-8 space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold">Activity</h1>
        <p className="text-sm text-vault-text-muted mt-1">Audit log of vault operations</p>
      </div>

      <div className="card">
        <div className="space-y-0">
          {MOCK_ACTIVITY.map((entry, i) => {
            const Icon = entry.icon
            const colorClass = ACTION_COLORS[entry.action] || 'text-vault-text-muted bg-vault-surface-hover'
            return (
              <div key={entry.id} className="flex items-start gap-4 py-3 relative">
                {i < MOCK_ACTIVITY.length - 1 && (
                  <div className="absolute left-5 top-10 bottom-0 w-px bg-vault-border" />
                )}
                <div className={`w-10 h-10 rounded-lg ${colorClass} flex items-center justify-center flex-shrink-0 relative z-10`}>
                  <Icon className="w-4 h-4" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium">{entry.action}</p>
                  <p className="text-xs text-vault-text-muted">{entry.detail}</p>
                </div>
                <span className="text-xs text-vault-text-dim whitespace-nowrap">
                  {new Date(entry.timestamp).toLocaleString()}
                </span>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
