import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'

export default function ManualAddPage() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ title: '', platform: '', date: '', description: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.title.trim()) return setError('Title is required')
    setLoading(true)
    setError('')
    try {
      await api.post('/certificates/manual', form)
      setSuccess(true)
    } catch (err) {
      if (err.response?.status === 409) {
        setError('This certificate already exists in your vault (duplicate detected).')
      } else {
        setError(err.response?.data?.error || 'Failed to add certificate')
      }
    } finally {
      setLoading(false)
    }
  }

  const handleAgain = () => {
    setForm({ title: '', platform: '', date: '', description: '' })
    setSuccess(false)
    setError('')
  }

  if (success) {
    return (
      <div className="p-6 lg:p-8 min-h-screen max-w-2xl">
        <div className="card p-8 border-vault-emerald/30 text-center animate-slide-up">
          <div className="w-14 h-14 rounded-2xl bg-vault-emerald/15 border border-vault-emerald/30 flex items-center justify-center mx-auto mb-4">
            <CheckIcon className="w-7 h-7 text-vault-emerald" />
          </div>
          <h2 className="font-display font-700 text-xl text-vault-text mb-2">Certificate Added!</h2>
          <p className="text-vault-muted text-sm mb-6">Your certificate has been saved to the vault.</p>
          <div className="flex justify-center gap-3">
            <button onClick={handleAgain} className="btn-ghost text-sm">Add Another</button>
            <button onClick={() => navigate('/dashboard')} className="btn-primary text-sm">View Dashboard</button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 lg:p-8 min-h-screen max-w-2xl">
      <div className="mb-8 animate-fade-in">
        <h1 className="font-display font-800 text-2xl text-vault-text">Add Certificate Manually</h1>
        <p className="text-vault-muted text-sm mt-1">Enter certificate details from any platform</p>
      </div>

      <div className="card p-6 animate-slide-up">
        {error && (
          <div className="mb-5 px-4 py-3 rounded-lg bg-vault-rose/10 border border-vault-rose/20 text-vault-rose text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="label">Certificate Title *</label>
            <input
              type="text"
              className="input-field"
              placeholder="e.g. Machine Learning Specialization"
              value={form.title}
              onChange={e => set('title', e.target.value)}
              required
            />
          </div>

          <div>
            <label className="label">Platform / Issuer</label>
            <input
              type="text"
              className="input-field"
              placeholder="e.g. Coursera, Google, AWS"
              value={form.platform}
              onChange={e => set('platform', e.target.value)}
            />
          </div>

          <div>
            <label className="label">Completion Date</label>
            <input
              type="date"
              className="input-field"
              value={form.date}
              onChange={e => set('date', e.target.value)}
            />
          </div>

          <div>
            <label className="label">Description <span className="normal-case font-400 text-vault-muted">(optional)</span></label>
            <textarea
              className="input-field resize-none h-24"
              placeholder="Brief description or notes about this certificate"
              value={form.description}
              onChange={e => set('description', e.target.value)}
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className="btn-ghost text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="btn-primary text-sm flex items-center gap-2 disabled:opacity-60"
            >
              {loading && <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
              {loading ? 'Saving…' : 'Add to Vault'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function CheckIcon({ className }) {
  return <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
}
