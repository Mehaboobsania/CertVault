import { useState, useEffect, useCallback } from 'react'
import api from '../services/api'
import { useAuth } from '../context/AuthContext'

const SOURCE_COLORS = {
  gmail: 'text-vault-rose bg-vault-rose/10 border-vault-rose/20',
  linkedin: 'text-blue-400 bg-blue-400/10 border-blue-400/20',
  upload: 'text-vault-gold bg-vault-gold/10 border-vault-gold/20',
  manual: 'text-vault-emerald bg-vault-emerald/10 border-vault-emerald/20',
}

const SOURCE_LABELS = {
  gmail: 'Gmail',
  linkedin: 'LinkedIn',
  upload: 'Upload',
  manual: 'Manual',
}

export default function DashboardPage() {
  const { user } = useAuth()
  const [certs, setCerts] = useState([])
  const [loading, setLoading] = useState(true)
  const [filterSource, setFilterSource] = useState('')
  const [filterPlatform, setFilterPlatform] = useState('')
  const [search, setSearch] = useState('')
  const [exporting, setExporting] = useState(false)
  const [deletingId, setDeletingId] = useState(null)
  const [toast, setToast] = useState(null)

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3000)
  }

  const fetchCerts = useCallback(async () => {
    setLoading(true)
    try {
      const params = {}
      if (filterSource) params.source = filterSource
      if (filterPlatform) params.platform = filterPlatform
      const res = await api.get('/certificates', { params })
      setCerts(res.data.certificates || [])
    } catch (err) {
      showToast('Failed to load certificates', 'error')
    } finally {
      setLoading(false)
    }
  }, [filterSource, filterPlatform])

  useEffect(() => { fetchCerts() }, [fetchCerts])

  const handleDelete = async (id) => {
    setDeletingId(id)
    try {
      await api.delete(`/certificates/${id}`)
      setCerts(c => c.filter(x => x._id !== id))
      showToast('Certificate removed')
    } catch {
      showToast('Failed to delete', 'error')
    } finally {
      setDeletingId(null)
    }
  }

  const handleExport = async (format) => {
    setExporting(true)
    try {
      const res = await api.get(`/certificates/export?format=${format}`, { responseType: 'blob' })
      const url = URL.createObjectURL(res.data)
      const a = document.createElement('a')
      a.href = url
      a.download = `certvault-export.${format === 'text' ? 'txt' : 'json'}`
      a.click()
      URL.revokeObjectURL(url)
      showToast('Export downloaded!')
    } catch {
      showToast('Export failed', 'error')
    } finally {
      setExporting(false)
    }
  }

  const displayed = certs.filter(c => {
    if (!search) return true
    const s = search.toLowerCase()
    return c.title.toLowerCase().includes(s) || c.platform.toLowerCase().includes(s)
  })

  const uniquePlatforms = [...new Set(certs.map(c => c.platform).filter(Boolean))]
  const stats = {
    total: certs.length,
    gmail: certs.filter(c => c.source === 'gmail').length,
    linkedin: certs.filter(c => c.source === 'linkedin').length,
    upload: certs.filter(c => c.source === 'upload').length,
    manual: certs.filter(c => c.source === 'manual').length,
  }

  return (
    <div className="p-6 lg:p-8 min-h-screen">
      {/* Toast */}
      {toast && (
        <div className={`fixed top-5 right-5 z-50 px-5 py-3 rounded-lg text-sm font-500 shadow-xl animate-slide-up
          ${toast.type === 'error' ? 'bg-vault-rose/20 border border-vault-rose/40 text-vault-rose' : 'bg-vault-emerald/20 border border-vault-emerald/40 text-vault-emerald'}`}>
          {toast.msg}
        </div>
      )}

      {/* Header */}
      <div className="mb-8 animate-fade-in">
        <div className="flex items-start justify-between flex-wrap gap-4">
          <div>
            <h1 className="font-display font-800 text-2xl text-vault-text">
              Good to see you, <span className="gradient-text">{user?.name?.split(' ')[0]}</span>
            </h1>
            <p className="text-vault-muted text-sm mt-1">Your achievement vault — {stats.total} certificate{stats.total !== 1 ? 's' : ''} stored</p>
          </div>
          <div className="flex gap-2">
            <button onClick={() => handleExport('json')} disabled={exporting || !certs.length}
              className="btn-ghost text-xs flex items-center gap-1.5 disabled:opacity-40">
              <DownloadIcon className="w-3.5 h-3.5" /> JSON
            </button>
            <button onClick={() => handleExport('text')} disabled={exporting || !certs.length}
              className="btn-ghost text-xs flex items-center gap-1.5 disabled:opacity-40">
              <DownloadIcon className="w-3.5 h-3.5" /> TXT
            </button>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-8">
        {[
          { label: 'Total', value: stats.total, color: 'text-vault-accent-bright' },
          { label: 'Gmail', value: stats.gmail, color: 'text-vault-rose' },
          { label: 'LinkedIn', value: stats.linkedin, color: 'text-blue-400' },
          { label: 'Uploaded', value: stats.upload, color: 'text-vault-gold' },
          { label: 'Manual', value: stats.manual, color: 'text-vault-emerald' },
        ].map((s, i) => (
          <div key={s.label} className={`card p-4 animate-slide-up stagger-${i + 1}`} style={{ animationFillMode: 'both' }}>
            <p className="text-vault-muted text-xs font-display uppercase tracking-wider mb-1">{s.label}</p>
            <p className={`font-display font-800 text-2xl ${s.color}`}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-6">
        <input
          type="text"
          placeholder="Search certificates…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="input-field max-w-xs"
        />
        <select
          value={filterSource}
          onChange={e => setFilterSource(e.target.value)}
          className="input-field max-w-[160px]"
        >
          <option value="">All Sources</option>
          <option value="gmail">Gmail</option>
          <option value="linkedin">LinkedIn</option>
          <option value="upload">Upload</option>
          <option value="manual">Manual</option>
        </select>
        <select
          value={filterPlatform}
          onChange={e => setFilterPlatform(e.target.value)}
          className="input-field max-w-[180px]"
        >
          <option value="">All Platforms</option>
          {uniquePlatforms.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
        {(filterSource || filterPlatform || search) && (
          <button
            onClick={() => { setFilterSource(''); setFilterPlatform(''); setSearch('') }}
            className="text-vault-muted hover:text-vault-text text-sm px-3 py-2 rounded-lg hover:bg-vault-card transition-colors"
          >
            Clear filters
          </button>
        )}
      </div>

      {/* Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="card p-5 animate-pulse">
              <div className="h-4 bg-vault-border rounded w-3/4 mb-3" />
              <div className="h-3 bg-vault-border rounded w-1/2 mb-2" />
              <div className="h-3 bg-vault-border rounded w-1/3" />
            </div>
          ))}
        </div>
      ) : displayed.length === 0 ? (
        <div className="text-center py-20">
          <div className="w-16 h-16 rounded-2xl bg-vault-card border border-vault-border flex items-center justify-center mx-auto mb-4">
            <InboxIcon className="w-7 h-7 text-vault-muted" />
          </div>
          <p className="font-display font-600 text-vault-text-dim">No certificates found</p>
          <p className="text-vault-muted text-sm mt-1">Connect a source or add one manually to get started</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {displayed.map((cert, i) => (
            <CertCard
              key={cert._id}
              cert={cert}
              index={i}
              onDelete={handleDelete}
              deletingId={deletingId}
            />
          ))}
        </div>
      )}
    </div>
  )
}

function CertCard({ cert, index, onDelete, deletingId }) {
  const delay = Math.min(index * 0.04, 0.3)
  return (
    <div
      className="card p-5 cert-card-hover animate-slide-up cursor-default"
      style={{ animationDelay: `${delay}s`, animationFillMode: 'both' }}
    >
      <div className="flex items-start justify-between gap-2 mb-3">
        <div className="w-9 h-9 rounded-xl bg-vault-accent/10 border border-vault-accent/20 flex items-center justify-center shrink-0">
          <AwardIcon className="w-4 h-4 text-vault-accent-bright" />
        </div>
        <span className={`text-[10px] font-display font-600 uppercase tracking-widest px-2 py-0.5 rounded-full border ${SOURCE_COLORS[cert.source] || 'text-vault-muted bg-vault-card border-vault-border'}`}>
          {SOURCE_LABELS[cert.source] || cert.source}
        </span>
      </div>

      <h3 className="font-display font-700 text-sm text-vault-text leading-snug mb-1 line-clamp-2">{cert.title}</h3>

      <div className="flex items-center gap-1.5 mt-2">
        <BuildingIcon className="w-3 h-3 text-vault-muted shrink-0" />
        <span className="text-vault-muted text-xs truncate">{cert.platform}</span>
      </div>

      {cert.date && (
        <div className="flex items-center gap-1.5 mt-1">
          <CalendarIcon className="w-3 h-3 text-vault-muted shrink-0" />
          <span className="text-vault-muted text-xs">{cert.date}</span>
        </div>
      )}

      <div className="mt-4 pt-3 border-t border-vault-border flex items-center justify-between">
        <span className="text-vault-muted text-[10px] font-mono">
          {new Date(cert.createdAt).toLocaleDateString()}
        </span>
        <button
          onClick={() => onDelete(cert._id)}
          disabled={deletingId === cert._id}
          className="text-vault-muted hover:text-vault-rose transition-colors disabled:opacity-40"
          title="Delete"
        >
          {deletingId === cert._id
            ? <span className="w-3.5 h-3.5 border border-current border-t-transparent rounded-full animate-spin inline-block" />
            : <TrashIcon className="w-3.5 h-3.5" />
          }
        </button>
      </div>
    </div>
  )
}

function AwardIcon({ className }) {
  return <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="8" r="6"/><path d="M15.477 12.89L17 22l-5-3-5 3 1.523-9.11"/></svg>
}
function BuildingIcon({ className }) {
  return <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="9" width="18" height="12" rx="1"/><path d="M8 9V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v4"/></svg>
}
function CalendarIcon({ className }) {
  return <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
}
function DownloadIcon({ className }) {
  return <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
}
function InboxIcon({ className }) {
  return <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg>
}
function TrashIcon({ className }) {
  return <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>
}
