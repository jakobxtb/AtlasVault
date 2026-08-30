import { useState } from 'react'
import { Key, ArrowRight, Shield, Lock, Eye, EyeOff } from 'lucide-react'
import { clsx } from 'clsx'

interface LoginScreenProps {
  onUnlock: (password: string) => void
}

export default function LoginScreen({ onUnlock }: LoginScreenProps) {
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isNew, setIsNew] = useState(false)
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (isNew) {
      if (password.length < 8) {
        setError('Password must be at least 8 characters')
        return
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match')
        return
      }
    }

    if (!password) {
      setError('Password is required')
      return
    }

    onUnlock(password)
  }

  return (
    <div className="min-h-screen bg-vault-bg flex items-center justify-center p-8">
      <div className="w-full max-w-md animate-fade-in">
        {/* Logo */}
        <div className="flex flex-col items-center mb-10">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-vault-accent to-blue-700 flex items-center justify-center mb-6 shadow-lg shadow-vault-accent/20">
            <Key className="w-7 h-7 text-white" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight mb-1">AtlasVault</h1>
          <p className="text-sm text-vault-text-muted">Your data. Your machine. Your keys.</p>
        </div>

        {/* Card */}
        <div className="card">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="text-center mb-2">
              <h2 className="text-lg font-semibold">
                {isNew ? 'Create Vault' : 'Unlock Vault'}
              </h2>
              <p className="text-sm text-vault-text-muted mt-1">
                {isNew
                  ? 'Set a strong password for your new vault'
                  : 'Enter your vault password to continue'}
              </p>
            </div>

            {/* Password */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-vault-text-muted uppercase tracking-wider">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-vault-text-dim" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input-field w-full pl-10 pr-10 font-mono"
                  placeholder="Enter vault password"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-vault-text-dim hover:text-vault-text transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Confirm Password (new vault only) */}
            {isNew && (
              <div className="space-y-1.5 animate-fade-in">
                <label className="text-xs font-medium text-vault-text-muted uppercase tracking-wider">
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-vault-text-dim" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="input-field w-full pl-10 font-mono"
                    placeholder="Confirm vault password"
                  />
                </div>
              </div>
            )}

            {/* Error */}
            {error && (
              <div className="flex items-center gap-2 text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
                <Shield className="w-4 h-4 flex-shrink-0" />
                {error}
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              className={clsx(
                'w-full flex items-center justify-center gap-2 py-3 rounded-lg font-medium transition-all duration-200',
                'bg-vault-accent hover:bg-vault-accent-hover text-white active:scale-[0.98]'
              )}
            >
              {isNew ? 'Create Vault' : 'Unlock'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Toggle new/existing */}
          <div className="mt-4 text-center">
            <button
              onClick={() => {
                setIsNew(!isNew)
                setError('')
                setPassword('')
                setConfirmPassword('')
              }}
              className="text-sm text-vault-text-muted hover:text-vault-accent transition-colors"
            >
              {isNew ? 'Already have a vault? Unlock it' : 'First time? Create a new vault'}
            </button>
          </div>
        </div>

        {/* Footer */}
        <p className="text-center text-xs text-vault-text-dim mt-8">
          AES-256-GCM · Argon2id · Local-only storage
        </p>
      </div>
    </div>
  )
}
