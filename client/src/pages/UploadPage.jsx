import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'

export default function UploadPage() {
  const [file, setFile] = useState(null)
  const [dragOver, setDragOver] = useState(false)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const inputRef = useRef(null)
  const navigate = useNavigate()

  const handleFile = (f) => {
    if (!f) return
    const allowed = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg']
    if (!allowed.includes(f.type)) {
      setError('Only PDF and image files (JPG, PNG) are supported.')
      return
    }
    if (f.size > 10 * 1024 * 1024) {
      setError('File must be under 10MB.')
      return
    }
    setError('')
    setFile(f)
    setResult(null)
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setDragOver(false)
    const f = e.dataTransfer.files[0]
    handleFile(f)
  }

  const handleSubmit = async () => {
    if (!file) return
    setLoading(true)
    setError('')
    try {
      const formData = new FormData()
      formData.append('file', file)
      const res = await api.post('/certificates/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })
      setResult(res.data.certificate)
      setFile(null)
    } catch (err) {
      if (err.response?.status === 409) {
        setError('Duplicate detected — this certificate already exists in your vault.')
      } else {
        setError(err.response?.data?.error || 'Upload failed')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="p-6 lg:p-8 min-h-screen max-w-2xl">
      <div className="mb-8 animate-fade-in">
        <h1 className="font-display font-800 text-2xl text-vault-text">Upload Certificate</h1>
        <p className="text-vault-muted text-sm mt-1">Upload a PDF or image — we'll automatically extract the details</p>
      </div>

      {result ? (
        <div className="card p-6 border-vault-emerald/30 animate-slide-up">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-10 h-10 rounded-xl bg-vault-emerald/15 border border-vault-emerald/30 flex items-center justify-center">
              <CheckIcon className="w-5 h-5 text-vault-emerald" />
            </div>
            <div>
              <p className="font-display font-700 text-sm text-vault-text">Certificate added!</p>
              <p className="text-vault-muted text-xs">Successfully parsed and stored</p>
            </div>
          </div>
          <div className="bg-vault-surface rounded-lg p-4 space-y-2 mb-5">
            <Row label="Title" value={result.title} />
            <Row label="Platform" value={result.platform} />
            <Row label="Date" value={result.date || 'Not detected'} />
            <Row label="Source" value="Upload" />
          </div>
          <div className="flex gap-2">
            <button onClick={() => setResult(null)} className="btn-ghost text-sm">Upload Another</button>
            <button onClick={() => navigate('/dashboard')} className="btn-primary text-sm">View Dashboard</button>
          </div>
        </div>
      ) : (
        <div className="space-y-5 animate-slide-up">
          {/* Drop zone */}
          <div
            onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            onClick={() => inputRef.current?.click()}
            className={`border-2 border-dashed rounded-xl p-12 text-center cursor-pointer transition-all duration-200
              ${dragOver ? 'border-vault-accent bg-vault-accent/5' : 'border-vault-border hover:border-vault-accent/50 hover:bg-vault-card'}
              ${file ? 'border-vault-emerald/50 bg-vault-emerald/5' : ''}`}
          >
            <input
              ref={inputRef}
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              className="hidden"
              onChange={e => handleFile(e.target.files[0])}
            />
            {file ? (
              <div>
                <div className="w-12 h-12 rounded-xl bg-vault-emerald/15 border border-vault-emerald/30 flex items-center justify-center mx-auto mb-3">
                  <FileIcon className="w-6 h-6 text-vault-emerald" />
                </div>
                <p className="font-display font-600 text-sm text-vault-text">{file.name}</p>
                <p className="text-vault-muted text-xs mt-1">{(file.size / 1024).toFixed(1)} KB</p>
              </div>
            ) : (
              <div>
                <div className="w-12 h-12 rounded-xl bg-vault-card border border-vault-border flex items-center justify-center mx-auto mb-3">
                  <UploadIcon className="w-6 h-6 text-vault-muted" />
                </div>
                <p className="font-display font-600 text-sm text-vault-text">Drop your file here</p>
                <p className="text-vault-muted text-xs mt-1">or click to browse — PDF, JPG, PNG up to 10MB</p>
              </div>
            )}
          </div>

          {error && (
            <div className="px-4 py-3 rounded-lg bg-vault-rose/10 border border-vault-rose/20 text-vault-rose text-sm">
              {error}
            </div>
          )}

          <div className="flex gap-3">
            {file && (
              <button onClick={() => { setFile(null); setError('') }} className="btn-ghost text-sm">
                Clear
              </button>
            )}
            <button
              onClick={handleSubmit}
              disabled={!file || loading}
              className="btn-primary text-sm flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading && <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
              {loading ? 'Uploading…' : 'Upload & Extract'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

function Row({ label, value }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-vault-muted text-xs font-display uppercase tracking-wider">{label}</span>
      <span className="text-vault-text text-xs font-500">{value}</span>
    </div>
  )
}

function CheckIcon({ className }) {
  return <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
}
function FileIcon({ className }) {
  return <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><polyline points="13 2 13 9 20 9"/></svg>
}
function UploadIcon({ className }) {
  return <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="16 16 12 12 8 16"/><line x1="12" y1="12" x2="12" y2="21"/><path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3"/></svg>
}
