import { useState, useEffect, useCallback } from 'react'
import { BrowserRouter as Router, Routes, Route, NavLink, useLocation } from 'react-router-dom'
import {
  LayoutDashboard, Search, FolderOpen, FileText, Lock, Shield,
  Settings, Key, Terminal, ChevronLeft, ChevronRight, LogOut,
  Plus, Activity, Clock, Database, AlertTriangle
} from 'lucide-react'
import { clsx } from 'clsx'
import Dashboard from './pages/Dashboard'
import VaultView from './pages/VaultView'
import SearchView from './pages/SearchView'
import CollectionsView from './pages/CollectionsView'
import SecretsView from './pages/SecretsView'
import EnvironmentView from './pages/EnvironmentView'
import ActivityView from './pages/ActivityView'
import SettingsView from './pages/SettingsView'
import SecurityCenter from './pages/SecurityCenter'
import LoginScreen from './pages/LoginScreen'
import type { VaultState } from './types/vault'

const NAV_ITEMS = [
  { path: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { path: '/vault', icon: FileText, label: 'Vault' },
  { path: '/search', icon: Search, label: 'Search' },
  { path: '/collections', icon: FolderOpen, label: 'Collections' },
  { path: '/secrets', icon: Lock, label: 'Secrets' },
  { path: '/environment', icon: Terminal, label: 'Environment' },
  { path: '/activity', icon: Activity, label: 'Activity' },
  { path: '/security', icon: Shield, label: 'Security' },
  { path: '/settings', icon: Settings, label: 'Settings' },
]

function Sidebar({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  const location = useLocation()
  return (
    <aside
      className={clsx(
        'h-screen bg-vault-surface border-r border-vault-border flex flex-col transition-all duration-300',
        collapsed ? 'w-16' : 'w-56'
      )}
    >
      <div className="flex items-center gap-3 px-4 h-14 border-b border-vault-border">
        <div className="w-8 h-8 rounded-lg bg-vault-accent flex items-center justify-center flex-shrink-0">
          <Key className="w-4 h-4 text-white" />
        </div>
        {!collapsed && (
          <span className="font-semibold text-sm tracking-tight">AtlasVault</span>
        )}
      </div>

      <nav className="flex-1 py-3 px-2 space-y-0.5 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon
          const active = location.pathname === item.path
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={clsx(
                'flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-all duration-150',
                active
                  ? 'bg-vault-accent/15 text-vault-accent'
                  : 'text-vault-text-muted hover:text-vault-text hover:bg-vault-surface-hover'
              )}
              title={collapsed ? item.label : undefined}
            >
              <Icon className="w-4 h-4 flex-shrink-0" />
              {!collapsed && <span>{item.label}</span>}
            </NavLink>
          )
        })}
      </nav>

      <div className="p-2 border-t border-vault-border space-y-1">
        <button
          onClick={onToggle}
          className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-vault-text-muted hover:text-vault-text hover:bg-vault-surface-hover w-full transition-colors"
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          {!collapsed && <span>Collapse</span>}
        </button>
      </div>
    </aside>
  )
}

function LockButton({ onLock }: { onLock: () => void }) {
  return (
    <button
      onClick={onLock}
      className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm text-vault-text-muted hover:text-red-400 hover:bg-red-500/10 transition-all duration-200"
      title="Lock vault"
    >
      <LogOut className="w-4 h-4" />
      <span className="hidden lg:inline">Lock</span>
    </button>
  )
}

export default function App() {
  const [collapsed, setCollapsed] = useState(false)
  const [vaultState, setVaultState] = useState<VaultState>({
    is_unlocked: false,
    vault_id: null,
    vault_name: null,
    last_unlock: null,
    last_lock: null,
    auto_lock_duration_minutes: 15,
    encryption_method: 'AES-256-GCM',
    kdf_method: 'Argon2id',
    item_count: 0,
    collection_count: 0,
  })
  const [password, setPassword] = useState('')

  const handleUnlock = useCallback((pw: string) => {
    setPassword(pw)
    setVaultState((prev) => ({
      ...prev,
      is_unlocked: true,
      last_unlock: new Date().toISOString(),
      vault_name: 'My Vault',
    }))
  }, [])

  const handleLock = useCallback(() => {
    setPassword('')
    setVaultState((prev) => ({
      ...prev,
      is_unlocked: false,
      last_lock: new Date().toISOString(),
    }))
  }, [])

  // Auto-lock timer
  useEffect(() => {
    if (!vaultState.is_unlocked) return
    const timer = setTimeout(() => {
      handleLock()
    }, vaultState.auto_lock_duration_minutes * 60 * 1000)
    return () => clearTimeout(timer)
  }, [vaultState.is_unlocked, vaultState.auto_lock_duration_minutes, handleLock])

  if (!vaultState.is_unlocked) {
    return <LoginScreen onUnlock={handleUnlock} />
  }

  return (
    <Router>
      <div className="flex h-screen overflow-hidden bg-vault-bg">
        <Sidebar collapsed={collapsed} onToggle={() => setCollapsed(!collapsed)} />
        <main className="flex-1 flex flex-col overflow-hidden">
          <header className="h-14 border-b border-vault-border flex items-center justify-between px-6 bg-vault-surface/50 backdrop-blur-sm">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                <span className="text-xs text-vault-text-muted">Vault Unlocked</span>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <span className="text-xs text-vault-text-dim font-mono">
                {vaultState.encryption_method}
              </span>
              <LockButton onLock={handleLock} />
            </div>
          </header>
          <div className="flex-1 overflow-y-auto">
            <Routes>
              <Route path="/" element={<Dashboard vaultState={vaultState} />} />
              <Route path="/vault" element={<VaultView password={password} />} />
              <Route path="/search" element={<SearchView password={password} />} />
              <Route path="/collections" element={<CollectionsView />} />
              <Route path="/secrets" element={<SecretsView password={password} />} />
              <Route path="/environment" element={<EnvironmentView password={password} />} />
              <Route path="/activity" element={<ActivityView />} />
              <Route path="/security" element={<SecurityCenter vaultState={vaultState} />} />
              <Route path="/settings" element={<SettingsView vaultState={vaultState} />} />
            </Routes>
          </div>
        </main>
      </div>
    </Router>
  )
}
