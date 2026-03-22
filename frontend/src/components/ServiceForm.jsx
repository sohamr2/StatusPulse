import { useState } from 'react'
import { Plus, Save } from 'lucide-react'

const STATUS_OPTIONS = ['operational', 'degraded', 'outage', 'maintenance']
const INTERVAL_OPTIONS = [
  { label: '1 minute', value: 60 },
  { label: '5 minutes', value: 300 },
  { label: '10 minutes', value: 600 },
  { label: '30 minutes', value: 1800 },
]

export default function ServiceForm({ onSubmit, initial = {}, submitLabel = 'Add Service', isEdit = false }) {
  const [name, setName] = useState(initial.name ?? '')
  const [domain, setDomain] = useState(initial.domain ?? '')
  const [status, setStatus] = useState(initial.status ?? 'operational')
  const [description, setDescription] = useState(initial.description ?? '')
  const [url, setUrl] = useState(initial.url ?? '')
  const [interval, setInterval] = useState(initial.check_interval_seconds ?? 300)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!name.trim() || !domain.trim()) return
    setSubmitting(true)
    setError(null)
    try {
      await onSubmit({
        name: name.trim(),
        domain: domain.trim(),
        status,
        description: description.trim() || null,
        url: url.trim() || null,
        check_interval_seconds: Number(interval),
      })
      if (!isEdit) {
        setName('')
        setDomain('')
        setStatus('operational')
        setDescription('')
        setUrl('')
        setInterval(300)
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  const inputClass =
    'w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent transition-shadow duration-150'

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1.5">
            Service name <span className="text-red-400">*</span>
          </label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. API Gateway"
            required
            className={inputClass}
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1.5">
            Domain <span className="text-red-400">*</span>
          </label>
          <input
            value={domain}
            onChange={(e) => setDomain(e.target.value)}
            placeholder="e.g. api.example.com"
            required
            className={inputClass}
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-600 mb-1.5">
          Monitor URL{' '}
          <span className="text-slate-400 font-normal">(optional — leave blank to disable auto-ping)</span>
        </label>
        <input
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://api.example.com/health"
          type="url"
          className={inputClass}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1.5">Status</label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className={`${inputClass} cursor-pointer`}
          >
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s.charAt(0).toUpperCase() + s.slice(1)}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1.5">Check interval</label>
          <select
            value={interval}
            onChange={(e) => setInterval(e.target.value)}
            className={`${inputClass} cursor-pointer`}
          >
            {INTERVAL_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-600 mb-1.5">
          Description <span className="text-slate-400 font-normal">(optional)</span>
        </label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Brief description of this service"
          rows={2}
          className={`${inputClass} resize-none`}
        />
      </div>

      {error && (
        <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-md px-3 py-2">{error}</p>
      )}

      <button
        type="submit"
        disabled={submitting || !name.trim() || !domain.trim()}
        className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 text-white text-sm font-medium rounded-md hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors duration-150 cursor-pointer"
      >
        {isEdit ? <Save className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
        {submitting ? 'Saving…' : submitLabel}
      </button>
    </form>
  )
}
