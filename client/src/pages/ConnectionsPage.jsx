import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import api from '../services/api'

const PLATFORM_META = {
  gmail: {
    icon: MailIcon,
    color: 'text-vault-rose',
    bg: 'bg-vault-rose/10',
    border: 'border-vault-rose/20',
    description: 'Automatically scan your Gmail for certificate confirmation emails.',
    authType: 'oauth',
  },
  linkedin: {
    icon: LinkedInIcon,
    color: 'text-blue-400',
    bg: 'bg-blue-400/10',
    border: 'border-blue-400/20',
    description: 'Import certifications from your LinkedIn profile via JSON export.',
    authType: 'manual',
    route: '/linkedin',
  },
  manual: {
    icon: EditIcon,
    color: 'text-vault-emerald',
    bg: 'bg-vault-emerald/10',
    border: 'border-vault-emerald/20',
    description: 'Manually enter certificates from any platform or program.',
    authType: 'none',
    route: '/manual',
  },
  upload: {
    icon: UploadIcon,
    color: 'text-vault-gold',
    bg: 'bg-vault-gold/10',
    border: 'border-vault-gold/20',
    description: 'Upload PDF certificates for automatic title and date extraction.',
    authType: 'none',
    route: '/upload',
  },
}

export default function ConnectionsPage() {
  const [platforms, setPlatforms] = useState([])
  const [loading, setLoading] = useState(true)
  const [gmailLoading, setGmailLoading] = useState(false)
  const [syncLoading, setSyncLoading] = useState(false)
  const [disconnecting, setDisconnecting] = useState(null)
  const [toast, setToast] = useState(null)
  const navigate = useNavigate()
  const location = useLocation()

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 4000)
  }

  useEffect(() => {
    const params = new URLSearchParams(location.search)
    if (params.get('connected') === 'gmail') showToast('Gmail connected successfully!')
    if (params.get('error')) showToast('Connection failed: ' + params.get('error'), 'error')
    window.history.replaceState({}, '', '/connections')
  }, [location.search])

  const fetchConnections = async () => {
    setLoading(true)
    try {
      const res = await api.get('/connections')
      setPlatforms(res.data.platforms || [])
    } catch {
      showToast('Failed to load connections', 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchConnections() }, [])

  const handleGmailConnect = async () => {
    setGmailLoading(true)
    try {
      const res = await api.get('/gmail/connect')
      window.location.href = res.data.authUrl
    } catch {
      showToast('Failed to initiate Gmail OAuth', 'error')
      setGmailLoading(false)
    }
  }

  const handleGmailSync = async () => {
    setSyncLoading(true)
    try {
      const res = await api.get('/gmail/fetch-certificates')
      showToast(`${res.data.message}`)
      fetchConnections()
    } catch (err) {
      showToast(err.response?.data?.error || 'Sync failed', 'error')
    } finally {
      setSyncLoading(false)
    }
  }

  const handleDisconnect = async (platformId) => {
    setDisconnecting(platformId)
    try {
      await api.post('/connections/disconnect', { platform: platformId })
      showToast(`${platformId} disconnected`)
      fetchConnections()
    } catch {
      showToast('Failed to disconnect', 'error')
    } finally {
      setDisconnecting(null)
    }
  }

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center min-h-screen">
        <div className="w-8 h-8 border-2 border-vault-accent border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div className="p-6 lg:p-8 min-h-screen">
      {toast && (
        <div className={`fixed top-5 right-5 z-50 px-5 py-3 rounded-lg text-sm font-500 shadow-xl animate-slide-up
          ${toast.type === 'error' ? 'bg-vault-rose/20 border border-vault-rose/40 text-vault-rose' : 'bg-vault-emerald/20 border border-vault-emerald/40 text-vault-emerald'}`}>
          {toast.msg}
        </div>
      )}

      <div className="mb-8 animate-fade-in">
        <h1 className="font-display font-800 text-2xl text-vault-text">Connections</h1>
        <p className="text-vault-muted text-sm mt-1">Connect platforms to automatically discover and import your certificates</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {platforms.map((platform, i) => {
          const meta = PLATFORM_META[platform.id] || {}
          const Icon = meta.icon || DefaultIcon
          const isConnected = platform.status === 'connected'

          return (
            <div
              key={platform.id}
              className={`card p-6 animate-slide-up transition-all duration-200 ${isConnected ? 'border-vault-accent/30' : ''}`}
              style={{ animationDelay: `${i * 0.07}s`, animationFillMode: 'both' }}
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className={`w-11 h-11 rounded-xl ${meta.bg || 'bg-vault-card'} border ${meta.border || 'border-vault-border'} flex items-center justify-center`}>
                    <Icon className={`w-5 h-5 ${meta.color || 'text-vault-muted'}`} />
                  </div>
                  <div>
                    <h3 className="font-display font-700 text-sm text-vault-text">{platform.name}</h3>
                    <span className={`inline-flex items-center gap-1 text-[10px] font-display font-600 uppercase tracking-wider mt-0.5
                      ${isConnected ? 'text-vault-emerald' : 'text-vault-muted'}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${isConnected ? 'bg-vault-emerald animate-pulse-slow' : 'bg-vault-muted'}`} />
                      {isConnected ? 'Connected' : 'Not Connected'}
                    </span>
                  </div>
                </div>
              </div>

              <p className="text-vault-muted text-xs leading-relaxed mb-5">{platform.description}</p>

              {platform.id === 'gmail' && (
                <div className="space-y-2">
                  {!isConnected ? (
                    <button
                      onClick={handleGmailConnect}
                      disabled={gmailLoading}
                      className="w-full btn-primary flex items-center justify-center gap-2 disabled:opacity-60"
                    >
                      {gmailLoading && <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
                      {gmailLoading ? 'Redirecting…' : 'Connect with Google'}
                    </button>
                  ) : (
                    <div className="flex gap-2">
                      <button
                        onClick={handleGmailSync}
                        disabled={syncLoading}
                        className="flex-1 btn-primary flex items-center justify-center gap-2 disabled:opacity-60 text-xs"
                      >
                        {syncLoading && <span className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
                        {syncLoading ? 'Syncing…' : 'Sync Now'}
                      </button>
                      <button
                        onClick={() => handleDisconnect('gmail')}
                        disabled={disconnecting === 'gmail'}
                        className="btn-ghost text-xs text-vault-rose border-vault-rose/30 hover:bg-vault-rose/10"
                      >
                        Disconnect
                      </button>
                    </div>
                  )}
                  {isConnected && platform.lastSyncedAt && (
                    <p className="text-vault-muted text-[10px] text-center">
                      Last synced: {new Date(platform.lastSyncedAt).toLocaleString()}
                    </p>
                  )}
                </div>
              )}

              {platform.id !== 'gmail' && (
                <div className="flex gap-2">
                  <button
                    onClick={() => navigate(meta.route || `/${platform.id}`)}
                    className="flex-1 btn-primary text-xs"
                  >
                    {platform.id === 'linkedin' ? 'Import Data' : platform.id === 'upload' ? 'Upload File' : 'Add Entry'}
                  </button>
                  {isConnected && (
                    <button
                      onClick={() => handleDisconnect(platform.id)}
                      disabled={disconnecting === platform.id}
                      className="btn-ghost text-xs text-vault-rose border-vault-rose/30 hover:bg-vault-rose/10"
                    >
                      Reset
                    </button>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Extensibility callout */}
      <div className="mt-8 card p-5 border-dashed animate-fade-in">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-vault-accent/10 border border-vault-accent/20 flex items-center justify-center">
            <PlusIcon className="w-4 h-4 text-vault-accent-bright" />
          </div>
          <div>
            <p className="font-display font-600 text-sm text-vault-text">More integrations coming soon</p>
            <p className="text-vault-muted text-xs mt-0.5">Coursera, Udemy, edX, AWS, and more will be available in future updates</p>
          </div>
        </div>
      </div>
    </div>
  )
}

function MailIcon({ className }) {
  return <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
}
function LinkedInIcon({ className }) {
  return <svg className={className} viewBox="0 0 24 24" fill="currentColor"><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/><rect x="2" y="9" width="4" height="12"/><circle cx="4" cy="4" r="2"/></svg>
}
function EditIcon({ className }) {
  return <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
}
function UploadIcon({ className }) {
  return <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="16 16 12 12 8 16"/><line x1="12" y1="12" x2="12" y2="21"/><path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3"/></svg>
}
function DefaultIcon({ className }) {
  return <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/></svg>
}
function PlusIcon({ className }) {
  return <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
}
