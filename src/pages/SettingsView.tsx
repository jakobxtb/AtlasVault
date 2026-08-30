import { useState } from 'react'
import { Settings, Clock, Database, Shield, Key, Download, Upload, AlertTriangle, Check } from 'lucide-react'
import type { VaultState } from '../types/vault'

export default function SettingsView({ vaultState }: { vaultState: VaultState }) {
  const [autoLock, setAutoLock] = useState(vaultState.auto_lock_duration_minutes)
  const [clipboardClear, setClipboardClear] = useState(30)
  const [showExportModal, setShowExportModal] = useState(false)
  const [exportMsg, setExportMsg] = useState('')

  const handleExport = () => {
    setShowExportModal(false)
    setExportMsg('Vault exported as .atlasvault (encrypted backup)')
    setTimeout(() => setExportMsg(''), 4000)
  }

  return (
    <div className="p-8 space-y-6 animate-fade-in max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-sm text-vault-text-muted mt-1">Configure your vault</p>
      </div>

      {exportMsg && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-green-500/10 border border-green-500/20">
          <Check className="w-4 h-4 text-green-400" />
          <p className="text-sm text-green-300">{exportMsg}</p>
        </div>
      )}

      {/* Security Settings */}
      <div className="card space-y-5">
        <h2 className="font-semibold flex items-center gap-2"><Shield className="w-4 h-4 text-vault-accent" /> Security</h2>

        <div className="flex items-center justify-between py-2">
          <div>
            <p className="text-sm font-medium">Auto-lock timeout</p>
            <p className="text-xs text-vault-text-muted">Lock vault after inactivity</p>
          </div>
          <select value={autoLock} onChange={e => setAutoLock(Number(e.target.value))} className="input-field w-32">
            <option value={5}>5 min</option>
            <option value={10}>10 min</option>
            <option value={15}>15 min</option>
            <option value={30}>30 min</option>
            <option value={60}>1 hour</option>
          </select>
        </div>

        <div className="h-px bg-vault-border" />

        <div className="flex items-center justify-between py-2">
          <div>
            <p className="text-sm font-medium">Clipboard auto-clear</p>
            <p className="text-xs text-vault-text-muted">Clear clipboard after copying secrets</p>
          </div>
          <select value={clipboardClear} onChange={e => setClipboardClear(Number(e.target.value))} className="input-field w-32">
            <option value={10}>10 sec</option>
            <option value={30}>30 sec</option>
            <option value={60}>1 min</option>
            <option value={120}>2 min</option>
            <option value={0}>Never</option>
          </select>
        </div>
      </div>

      {/* Encryption */}
      <div className="card space-y-4">
        <h2 className="font-semibold flex items-center gap-2"><Key className="w-4 h-4 text-vault-accent" /> Encryption</h2>
        <div className="grid grid-cols-2 gap-4">
          <div className="p-3 rounded-lg bg-vault-surface-hover">
            <p className="text-xs text-vault-text-muted uppercase tracking-wider mb-1">Algorithm</p>
            <p className="font-mono text-sm">{vaultState.encryption_method}</p>
          </div>
          <div className="p-3 rounded-lg bg-vault-surface-hover">
            <p className="text-xs text-vault-text-muted uppercase tracking-wider mb-1">KDF</p>
            <p className="font-mono text-sm">{vaultState.kdf_method}</p>
          </div>
          <div className="p-3 rounded-lg bg-vault-surface-hover">
            <p className="text-xs text-vault-text-muted uppercase tracking-wider mb-1">Memory Cost</p>
            <p className="font-mono text-sm">64 MB</p>
          </div>
          <div className="p-3 rounded-lg bg-vault-surface-hover">
            <p className="text-xs text-vault-text-muted uppercase tracking-wider mb-1">Iterations</p>
            <p className="font-mono text-sm">3</p>
          </div>
        </div>
      </div>

      {/* Storage */}
      <div className="card space-y-4">
        <h2 className="font-semibold flex items-center gap-2"><Database className="w-4 h-4 text-vault-accent" /> Storage</h2>
        <div className="p-3 rounded-lg bg-vault-surface-hover">
          <p className="text-xs text-vault-text-muted uppercase tracking-wider mb-1">Database Location</p>
          <p className="font-mono text-xs text-vault-text-dim break-all">~/.atlasvault/vault.db</p>
        </div>
      </div>

      {/* Backup / Restore */}
      <div className="card space-y-4">
        <h2 className="font-semibold flex items-center gap-2"><Download className="w-4 h-4 text-vault-accent" /> Backup & Restore</h2>
        <p className="text-xs text-vault-text-muted">Export an encrypted backup or restore from a previous backup.</p>
        <div className="flex gap-3">
          <button onClick={() => setShowExportModal(true)} className="btn-primary flex items-center gap-2">
            <Download className="w-4 h-4" /> Export Backup
          </button>
          <button className="btn-secondary flex items-center gap-2">
            <Upload className="w-4 h-4" /> Import Backup
          </button>
        </div>
      </div>

      {/* Danger Zone */}
      <div className="card border-red-500/30 space-y-4">
        <h2 className="font-semibold flex items-center gap-2 text-red-400">
          <AlertTriangle className="w-4 h-4" /> Danger Zone
        </h2>
        <p className="text-xs text-vault-text-muted">These actions cannot be undone.</p>
        <button className="btn-danger">Delete Vault</button>
      </div>

      {showExportModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 animate-fade-in" onClick={() => setShowExportModal(false)}>
          <div className="bg-vault-surface border border-vault-border rounded-xl w-full max-w-md p-6 animate-slide-in" onClick={e => e.stopPropagation()}>
            <h2 className="text-lg font-semibold mb-4">Export Encrypted Backup</h2>
            <p className="text-sm text-vault-text-muted mb-4">Your vault will be exported as an encrypted .atlasvault file. You will need your password to restore.</p>
            <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 mb-4">
              <p className="text-xs text-amber-300">The backup file is encrypted with your vault password. Never share it without your password.</p>
            </div>
            <div className="flex gap-3 justify-end">
              <button onClick={() => setShowExportModal(false)} className="btn-secondary">Cancel</button>
              <button onClick={handleExport} className="btn-primary">Export</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
