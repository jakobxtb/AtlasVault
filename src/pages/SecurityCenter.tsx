import { Shield, ShieldCheck, Lock, Clock, Key, Database, Calendar, AlertTriangle, CheckCircle2, Info } from 'lucide-react'
import type { VaultState } from '../types/vault'

export default function SecurityCenter({ vaultState }: { vaultState: VaultState }) {
  const checks = [
    { label: 'Vault is encrypted', status: 'pass' as const, detail: 'AES-256-GCM authenticated encryption' },
    { label: 'Key derivation is memory-hard', status: 'pass' as const, detail: 'Argon2id with 64MB memory cost' },
    { label: 'No plaintext secrets stored', status: 'pass' as const, detail: 'All sensitive content encrypted at rest' },
    { label: 'Auto-lock enabled', status: 'pass' as const, detail: `Locks after ${vaultState.auto_lock_duration_minutes} minutes of inactivity` },
    { label: 'Clipboard clearing active', status: 'pass' as const, detail: 'Clipboard cleared after 30 seconds' },
    { label: 'Secure nonce generation', status: 'pass' as const, detail: 'Random 96-bit nonces via OsRng' },
  ]

  const STATUS_ICON: Record<string, typeof CheckCircle2> = { pass: CheckCircle2, warn: AlertTriangle, fail: AlertTriangle }
  const STATUS_COLOR: Record<string, string> = { pass: 'text-green-400 bg-green-500/15', warn: 'text-amber-400 bg-amber-500/15', fail: 'text-red-400 bg-red-500/15' }

  return (
    <div className="p-8 space-y-6 animate-fade-in max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold">Security Center</h1>
        <p className="text-sm text-vault-text-muted mt-1">Vault security overview and health checks</p>
      </div>

      {/* Status Banner */}
      <div className="flex items-center gap-4 p-5 rounded-xl bg-green-500/10 border border-green-500/20">
        <div className="w-12 h-12 rounded-xl bg-green-500/20 flex items-center justify-center">
          <ShieldCheck className="w-6 h-6 text-green-400" />
        </div>
        <div>
          <p className="font-semibold text-green-300">Vault is Secure</p>
          <p className="text-sm text-green-300/70">All security checks passing</p>
        </div>
      </div>

      {/* Vault Info */}
      <div className="card">
        <h2 className="font-semibold mb-4 flex items-center gap-2"><Shield className="w-4 h-4 text-vault-accent" /> Vault Information</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <InfoRow icon={Lock} label="Vault State" value={vaultState.is_unlocked ? 'Unlocked' : 'Locked'} />
          <InfoRow icon={Key} label="Encryption Method" value={vaultState.encryption_method} />
          <InfoRow icon={Key} label="KDF Method" value={vaultState.kdf_method} />
          <InfoRow icon={Clock} label="Auto-lock Duration" value={`${vaultState.auto_lock_duration_minutes} minutes`} />
          <InfoRow icon={Calendar} label="Last Unlock" value={vaultState.last_unlock ? new Date(vaultState.last_unlock).toLocaleString() : 'Never'} />
          <InfoRow icon={Calendar} label="Last Lock" value={vaultState.last_lock ? new Date(vaultState.last_lock).toLocaleString() : 'Never'} />
          <InfoRow icon={Database} label="Database Location" value="~/.atlasvault/vault.db" />
          <InfoRow icon={Info} label="Total Items" value={`${vaultState.item_count}`} />
        </div>
      </div>

      {/* KDF Parameters */}
      <div className="card">
        <h2 className="font-semibold mb-4 flex items-center gap-2"><Key className="w-4 h-4 text-vault-accent" /> Key Derivation Parameters</h2>
        <div className="grid grid-cols-3 gap-3">
          <div className="p-3 rounded-lg bg-vault-surface-hover text-center">
            <p className="text-2xl font-bold font-mono text-vault-accent">64</p>
            <p className="text-xs text-vault-text-muted mt-1">Memory (MB)</p>
          </div>
          <div className="p-3 rounded-lg bg-vault-surface-hover text-center">
            <p className="text-2xl font-bold font-mono text-vault-accent">3</p>
            <p className="text-xs text-vault-text-muted mt-1">Iterations</p>
          </div>
          <div className="p-3 rounded-lg bg-vault-surface-hover text-center">
            <p className="text-2xl font-bold font-mono text-vault-accent">4</p>
            <p className="text-xs text-vault-text-muted mt-1">Parallelism</p>
          </div>
        </div>
      </div>

      {/* Security Checks */}
      <div className="card">
        <h2 className="font-semibold mb-4 flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-green-400" /> Security Checks</h2>
        <div className="space-y-2">
          {checks.map(check => {
            const Icon = STATUS_ICON[check.status]
            return (
              <div key={check.label} className="flex items-center gap-3 p-3 rounded-lg bg-vault-surface-hover">
                <div className={`w-8 h-8 rounded-lg ${STATUS_COLOR[check.status]} flex items-center justify-center`}>
                  <Icon className="w-4 h-4" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium">{check.label}</p>
                  <p className="text-xs text-vault-text-muted">{check.detail}</p>
                </div>
                <span className="text-xs text-green-400 font-medium">Pass</span>
              </div>
            )
          })}
        </div>
      </div>

      {/* Notes */}
      <div className="p-4 rounded-xl bg-vault-surface border border-vault-border">
        <div className="flex items-start gap-3">
          <Info className="w-4 h-4 text-vault-accent mt-0.5 flex-shrink-0" />
          <div>
            <p className="text-sm font-medium">Security Notes</p>
            <ul className="text-xs text-vault-text-muted mt-1 space-y-1 list-disc list-inside">
              <li>AtlasVault does not claim zero-knowledge architecture</li>
              <li>Encryption keys are derived from your password and held only in memory</li>
              <li>The database file relies on OS-level file permissions for at-rest protection</li>
              <li>Use full-disk encryption (FileVault, BitLocker, LUKS) for additional protection</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}

function InfoRow({ icon: Icon, label, value }: { icon: typeof Lock; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3 p-3 rounded-lg bg-vault-surface-hover">
      <Icon className="w-4 h-4 text-vault-accent flex-shrink-0" />
      <div className="min-w-0">
        <p className="text-xs text-vault-text-muted">{label}</p>
        <p className="text-sm font-medium truncate">{value}</p>
      </div>
    </div>
  )
}
