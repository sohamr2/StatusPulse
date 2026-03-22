import { useEffect, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle, AlertTriangle, XCircle, Wrench, WifiOff, Settings } from 'lucide-react'
import { fetchStatuses, fetchUptime } from '../api'
import StatusBadge from '../components/StatusBadge'
import UptimeBar from '../components/UptimeBar'

const OVERALL = {
  operational: {
    label: 'All Systems Operational',
    bg: 'bg-green-50',
    border: 'border-green-200',
    text: 'text-green-800',
    Icon: CheckCircle,
    icon: 'text-green-500',
  },
  degraded: {
    label: 'Some Systems Experiencing Issues',
    bg: 'bg-amber-50',
    border: 'border-amber-200',
    text: 'text-amber-800',
    Icon: AlertTriangle,
    icon: 'text-amber-500',
  },
  outage: {
    label: 'Major System Outage',
    bg: 'bg-red-50',
    border: 'border-red-200',
    text: 'text-red-800',
    Icon: XCircle,
    icon: 'text-red-500',
  },
  maintenance: {
    label: 'System Under Maintenance',
    bg: 'bg-blue-50',
    border: 'border-blue-200',
    text: 'text-blue-800',
    Icon: Wrench,
    icon: 'text-blue-500',
  },
}

function getOverall(statuses) {
  if (statuses.some((s) => s.status === 'outage')) return 'outage'
  if (statuses.some((s) => s.status === 'degraded')) return 'degraded'
  if (statuses.some((s) => s.status === 'maintenance')) return 'maintenance'
  return 'operational'
}

function useNow() {
  const [now, setNow] = useState(new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(id)
  }, [])
  return now
}

export default function StatusPage() {
  const [statuses, setStatuses] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  // Map of service_id → uptime summary
  const [uptimeMap, setUptimeMap] = useState({})
  const now = useNow()

  const load = useCallback(async () => {
    try {
      const data = await fetchStatuses()
      setStatuses(data)
      setError(null)
      return data
    } catch (err) {
      setError(err.message)
      return null
    } finally {
      setLoading(false)
    }
  }, [])

  const loadUptimes = useCallback(async (services) => {
    const monitored = services.filter((s) => s.url)
    const results = await Promise.allSettled(
      monitored.map((s) => fetchUptime(s.id, { hours: 168, limit: 90 }))
    )
    const map = {}
    monitored.forEach((s, i) => {
      if (results[i].status === 'fulfilled') {
        map[s.id] = results[i].value
      }
    })
    setUptimeMap(map)
  }, [])

  useEffect(() => {
    load().then((data) => {
      if (data) loadUptimes(data)
    })
    // Re-poll statuses every 30s; uptime bars refresh with it
    const id = setInterval(() => {
      load().then((data) => {
        if (data) loadUptimes(data)
      })
    }, 30000)
    return () => clearInterval(id)
  }, [load, loadUptimes])

  const overall = getOverall(statuses)
  const banner = OVERALL[overall]

  return (
    <div className="min-h-dvh bg-slate-50 flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-slate-100 px-4 sm:px-6 py-4">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <h1 className="text-base font-semibold text-slate-900 tracking-tight">StatusPulse</h1>
          <div className="flex items-center gap-4">
            <time className="text-xs text-slate-400 tabular-nums hidden sm:block">
              {now.toLocaleString('en-US', {
                weekday: 'short',
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
              })}
            </time>
            <Link
              to="/admin"
              className="flex items-center gap-1 text-xs text-slate-400 hover:text-slate-700 transition-colors duration-150 cursor-pointer"
            >
              <Settings className="w-3.5 h-3.5" />
              Admin
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-2xl w-full mx-auto px-4 sm:px-6 py-10 space-y-6">
        {/* Overall banner */}
        {!loading && !error && (
          <div
            className={`flex items-center gap-3 px-5 py-4 rounded-lg border ${banner.bg} ${banner.border}`}
            role="status"
            aria-live="polite"
          >
            <banner.Icon className={`w-5 h-5 flex-shrink-0 ${banner.icon}`} aria-hidden="true" />
            <span className={`text-sm font-medium ${banner.text}`}>{banner.label}</span>
          </div>
        )}

        {/* Loading skeleton */}
        {loading && (
          <div className="space-y-2" aria-busy="true" aria-label="Loading services">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-20 bg-slate-100 rounded-lg animate-pulse" />
            ))}
          </div>
        )}

        {/* Error state */}
        {error && (
          <div className="flex items-start gap-3 px-5 py-4 bg-red-50 border border-red-200 rounded-lg" role="alert">
            <WifiOff className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="text-sm font-medium text-red-800">Could not reach the API</p>
              <p className="text-xs text-red-600 mt-0.5">{error}</p>
              <button
                onClick={load}
                className="mt-2 text-xs font-medium text-red-700 underline hover:no-underline cursor-pointer"
              >
                Retry
              </button>
            </div>
          </div>
        )}

        {/* Service list */}
        {!loading && !error && (
          <div className="bg-white border border-slate-100 rounded-lg overflow-hidden divide-y divide-slate-100">
            {statuses.length === 0 ? (
              <div className="px-5 py-12 text-center">
                <p className="text-sm text-slate-400">No services configured yet.</p>
                <Link
                  to="/admin"
                  className="mt-2 inline-block text-xs font-medium text-slate-500 hover:text-slate-900 transition-colors duration-150 cursor-pointer"
                >
                  Add one in Admin →
                </Link>
              </div>
            ) : (
              statuses.map((service) => {
                const uptime = uptimeMap[service.id]
                return (
                  <Link
                    key={service.id}
                    to={`/status/${service.id}`}
                    className="block px-5 py-4 hover:bg-slate-50 transition-colors duration-150 cursor-pointer"
                  >
                    {/* Top row: name + badge */}
                    <div className="flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 truncate">{service.name}</p>
                        {service.description && (
                          <p className="text-xs text-slate-400 mt-0.5 truncate">{service.description}</p>
                        )}
                      </div>
                      <StatusBadge status={service.status} />
                    </div>

                    {/* Bottom row: uptime bar + stats (only for monitored services) */}
                    {service.url && (
                      <div className="mt-3 flex items-center gap-3">
                        <UptimeBar checks={uptime?.checks ?? []} maxBlocks={90} />
                        <div className="flex-shrink-0 text-right">
                          <p className="text-xs font-medium text-slate-700 tabular-nums">
                            {uptime
                              ? `${uptime.uptime_percent.toFixed(1)}%`
                              : `${service.current_uptime_percent.toFixed(1)}%`}
                          </p>
                          {uptime?.avg_response_time_ms != null && (
                            <p className="text-xs text-slate-400 tabular-nums">
                              avg {uptime.avg_response_time_ms}ms
                            </p>
                          )}
                        </div>
                      </div>
                    )}
                  </Link>
                )
              })
            )}
          </div>
        )}
      </main>

      <footer className="text-center py-6 text-xs text-slate-400 border-t border-slate-100">
        Powered by StatusPulse
      </footer>
    </div>
  )
}
