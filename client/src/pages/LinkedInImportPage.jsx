import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'

const SAMPLE_JSON = JSON.stringify([
  { "name": "Machine Learning", "authority": "Coursera", "startedOn": "2024-01" },
  { "name": "AWS Solutions Architect", "authority": "Amazon", "startedOn": "2023-11" }
], null, 2)

export default function LinkedInImportPage() {
  const navigate = useNavigate()
  const [mode, setMode] = useState('json') // 'json' | 'form'
  const [jsonText, setJsonText] = useState('')
  const [formEntries, setFormEntries] = useState([{ title: '', platform: '', date: '' }])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)

  const addRow = () => setFormEntries(e => [...e, { title: '', platform: '', date: '' }])
  const removeRow = (i) => setFormEntries(e => e.filter((_, idx) => idx !== i))
  const updateRow = (i, k, v) => setFormEntries(e => e.map((row, idx) => idx === i ? { ...row, [k]: v } : row))

  const handleSubmit = async () => {
    setError('')
    setLoading(true)
    try {
      const payload = mode === 'json'
        ? { jsonData: jsonText }
        : { certifications: formEntries.filter(r => r.title.trim()) }

      const res = await api.post('/linkedin/import', payload)
      setResult(res.data)
    } catch (err) {
      setError(err.response?.data?.error || 'Import failed')
    } finally {
      setLoading(false)
    }
  }

  if (result) {
    return (
      <div className="p-6 lg:p-8 min-h-screen max-w-2xl">
        <div className="card p-8 border-vault-emerald/30 text-center animate-slide-up">
          <div className="w-14 h-14 rounded-2xl bg-vault-emerald/15 border border-vault-emerald/30 flex items-center justify-center mx-auto mb-4">
            <CheckIcon className="w-7 h-7 text-vault-emerald" />
          </div>
          <h2 className="font-display font-700 text-xl text-vault-text mb-2">Import Complete!</h2>
          <div className="flex justify-center gap-6 my-4">
            <div>
              <p className="font-display font-800 text-3xl text-vault-emerald">{result.added}</p>
              <p className="text-vault-muted text-xs">Added</p>
            </div>
            <div className="w-px bg-vault-border" />
            <div>
              <p className="font-display font-800 text-3xl text-vault-muted">{result.skipped}</p>
              <p className="text-vault-muted text-xs">Duplicates skipped</p>
            </div>
          </div>
          <div className="flex justify-center gap-3 mt-6">
            <button onClick={() => setResult(null)} className="btn-ghost text-sm">Import More</button>
            <button onClick={() => navigate('/dashboard')} className="btn-primary text-sm">View Dashboard</button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 lg:p-8 min-h-screen max-w-2xl">
      <div className="mb-8 animate-fade-in">
        <h1 className="font-display font-800 text-2xl text-vault-text">LinkedIn Import</h1>
        <p className="text-vault-muted text-sm mt-1">Import certifications from your LinkedIn profile</p>
      </div>

      {/* How to export guide */}
      <div className="card p-4 mb-6 border-blue-400/20 bg-blue-400/5 animate-fade-in">
        <p className="font-display font-600 text-xs text-blue-300 mb-1">How to export from LinkedIn</p>
        <p className="text-vault-muted text-xs leading-relaxed">
          Go to LinkedIn → Settings → Data Privacy → Get a copy of your data → Select "Certifications" → Request archive. Use the JSON from the export or enter manually below.
        </p>
      </div>

      {/* Mode tabs */}
      <div className="flex gap-1 p-1 bg-vault-surface rounded-lg border border-vault-border mb-6 w-fit">
        {[['json', 'Paste JSON'], ['form', 'Manual Form']].map(([val, label]) => (
          <button
            key={val}
            onClick={() => setMode(val)}
            className={`px-4 py-2 rounded-md text-xs font-display font-600 transition-all duration-150
              ${mode === val ? 'bg-vault-card text-vault-text shadow-sm border border-vault-border' : 'text-vault-muted hover:text-vault-text'}`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="card p-6 animate-slide-up">
        {error && (
          <div className="mb-5 px-4 py-3 rounded-lg bg-vault-rose/10 border border-vault-rose/20 text-vault-rose text-sm">
            {error}
          </div>
        )}

        {mode === 'json' ? (
          <div>
            <label className="label">Paste LinkedIn JSON</label>
            <textarea
              className="input-field resize-none h-48 font-mono text-xs"
              placeholder={SAMPLE_JSON}
              value={jsonText}
              onChange={e => setJsonText(e.target.value)}
            />
            <p className="text-vault-muted text-xs mt-2">Accepts LinkedIn export format or array of {`{ name, authority, startedOn }`} objects</p>
          </div>
        ) : (
          <div className="space-y-3">
            {formEntries.map((row, i) => (
              <div key={i} className="flex gap-2 items-start">
                <div className="flex-1 grid grid-cols-3 gap-2">
                  <input
                    className="input-field text-xs"
                    placeholder="Certificate title"
                    value={row.title}
                    onChange={e => updateRow(i, 'title', e.target.value)}
                  />
                  <input
                    className="input-field text-xs"
                    placeholder="Platform / Issuer"
                    value={row.platform}
                    onChange={e => updateRow(i, 'platform', e.target.value)}
                  />
                  <input
                    type="date"
                    className="input-field text-xs"
                    value={row.date}
                    onChange={e => updateRow(i, 'date', e.target.value)}
                  />
                </div>
                {formEntries.length > 1 && (
                  <button onClick={() => removeRow(i)} className="text-vault-muted hover:text-vault-rose mt-3 transition-colors">
                    <XIcon className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
            <button onClick={addRow} className="text-vault-accent-bright text-xs hover:underline flex items-center gap-1">
              <PlusIcon className="w-3 h-3" /> Add another row
            </button>
          </div>
        )}

        <div className="flex gap-3 mt-6 pt-4 border-t border-vault-border">
          <button onClick={() => navigate('/dashboard')} className="btn-ghost text-sm">Cancel</button>
          <button
            onClick={handleSubmit}
            disabled={loading || (mode === 'json' ? !jsonText.trim() : formEntries.every(r => !r.title.trim()))}
            className="btn-primary text-sm flex items-center gap-2 disabled:opacity-50"
          >
            {loading && <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
            {loading ? 'Importing…' : 'Import Certificates'}
          </button>
        </div>
      </div>
    </div>
  )
}

function CheckIcon({ className }) {
  return <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
}
function XIcon({ className }) {
  return <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
}
function PlusIcon({ className }) {
  return <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
}
