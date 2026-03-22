import { useEffect, useState, useCallback } from 'react'
import { useParams, Link } from 'react-router-dom'
import { ArrowLeft, WifiOff, ExternalLink } from 'lucide-react'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import { fetchStatus, fetchUptime } from '../api'
import StatusBadge from '../components/StatusBadge'
import UptimeBar from '../components/UptimeBar'

function StatCard({ label, value, sub }) {
  return (
    <div className="bg-white border border-slate-100 rounded-lg px-5 py-4">
      <p className="text-xs font-medium text-slate-400 uppercase tracking-widest">{label}</p>
      <p className="text-2xl font-semibold text-slate-900 mt-1 tabular-nums">{value}</p>
      {sub && <p className="text-xs text-slate-400 mt-0.5">{sub}</p>}
    </div>
  )
}

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-white border border-slate-200 rounded-md shadow-sm px-3 py-2">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="text-sm font-medium text-slate-900">{payload[0].value}ms</p>
    </div>
  )
}

export default function ServiceDetailPage() {
  const { id } = useParams()
  const [service, setService] = useState(null)
  const [uptime24, setUptime24] = useState(null)
  const [uptime7d, setUptime7d] = useState(null)
  const [uptime30d, setUptime30d] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const load = useCallback(async () => {
    try {
      const [svc, u24, u7d, u30d] = await Promise.all([
        fetchStatus(id),
        fetchUptime(id, { hours: 24, limit: 200 }),
        fetchUptime(id, { hours: 168, limit: 90 }),
        fetchUptime(id, { hours: 720, limit: 90 }),
      ])
      setService(svc)
      setUptime24(u24)
      setUptime7d(u7d)
      setUptime30d(u30d)
      setError(null)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    load()
    const interval = setInterval(load, 30000)
    return () => clearInterval(interval)
  }, [load])

  // Build chart data from 24h checks
  const chartData = (uptime24?.checks ?? [])
    .filter((c) => c.response_time_ms != null)
    .map((c) => ({
      time: new Date(c.timestamp).toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
      }),
      ms: c.response_time_ms,
    }))

  // Recent checks table (last 20)
  const recentChecks = [...(uptime24?.checks ?? [])].reverse().slice(0, 20)

  if (loading) {
    return (
      <div className="min-h-dvh bg-slate-50">
        <header className="bg-white border-b border-slate-100 px-4 sm:px-6 py-4">
          <div className="max-w-3xl mx-auto">
            <div className="h-4 w-32 bg-slate-100 rounded animate-pulse" />
          </div>
        </header>
        <main className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-24 bg-slate-100 rounded-lg animate-pulse" />
          ))}
        </main>
      </div>
    )
  }

  if (error || !service) {
    return (
      <div className="min-h-dvh bg-slate-50 flex items-center justify-center">
        <div className="text-center space-y-3">
          <WifiOff className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-sm text-slate-500">{error ?? 'Service not found'}</p>
          <Link to="/" className="text-xs text-slate-400 hover:text-slate-700 cursor-pointer">
            ← Back to status page
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-dvh bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-100 px-4 sm:px-6 py-4">
        <div className="max-w-3xl mx-auto flex items-center gap-3">
          <Link
            to="/"
            className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-900 transition-colors duration-150 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            All services
          </Link>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-8">
        {/* Service header */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold text-slate-900">{service.name}</h1>
            {service.description && (
              <p className="text-sm text-slate-400 mt-1">{service.description}</p>
            )}
            {service.url && (
              <a
                href={service.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 mt-2 text-xs text-slate-400 hover:text-slate-700 transition-colors duration-150 cursor-pointer font-mono"
              >
                {service.url}
                <ExternalLink className="w-3 h-3" aria-hidden="true" />
              </a>
            )}
          </div>
          <StatusBadge status={service.status} />
        </div>

        {/* Uptime stat cards */}
        <div className="grid grid-cols-3 gap-3">
          <StatCard
            label="24h uptime"
            value={`${uptime24?.uptime_percent?.toFixed(2) ?? '—'}%`}
            sub={`${uptime24?.total_checks ?? 0} checks`}
          />
          <StatCard
            label="7d uptime"
            value={`${uptime7d?.uptime_percent?.toFixed(2) ?? '—'}%`}
          />
          <StatCard
            label="30d uptime"
            value={`${uptime30d?.uptime_percent?.toFixed(2) ?? '—'}%`}
          />
        </div>

        {/* 30-day uptime bar */}
        {service.url && (
          <div className="bg-white border border-slate-100 rounded-lg px-5 py-5">
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">
                Last 30 days
              </p>
              {uptime30d?.avg_response_time_ms != null && (
                <p className="text-xs text-slate-400 tabular-nums">
                  avg {uptime30d.avg_response_time_ms}ms
                </p>
              )}
            </div>
            <UptimeBar checks={uptime30d?.checks ?? []} maxBlocks={90} />
          </div>
        )}

        {/* Response time chart (last 24h) */}
        {service.url && chartData.length > 0 && (
          <div className="bg-white border border-slate-100 rounded-lg px-5 py-5">
            <p className="text-xs font-semibold uppercase tracking-widest text-slate-400 mb-4">
              Response time — last 24h
            </p>
            <ResponsiveContainer width="100%" height={180}>
              <LineChart data={chartData} margin={{ top: 4, right: 4, bottom: 0, left: -10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis
                  dataKey="time"
                  tick={{ fontSize: 10, fill: '#94a3b8' }}
                  tickLine={false}
                  axisLine={false}
                  interval="preserveStartEnd"
                />
                <YAxis
                  tick={{ fontSize: 10, fill: '#94a3b8' }}
                  tickLine={false}
                  axisLine={false}
                  unit="ms"
                />
                <Tooltip content={<CustomTooltip />} />
                <Line
                  type="monotone"
                  dataKey="ms"
                  stroke="#1e293b"
                  strokeWidth={1.5}
                  dot={false}
                  activeDot={{ r: 3, fill: '#1e293b' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Recent checks table */}
        {service.url && (
          <div className="bg-white border border-slate-100 rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100">
              <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">
                Recent checks
              </p>
            </div>
            <div className="divide-y divide-slate-50">
              {recentChecks.length === 0 ? (
                <p className="px-5 py-8 text-sm text-slate-400 text-center">
                  No checks yet — waiting for first monitor run.
                </p>
              ) : (
                recentChecks.map((check) => (
                  <div
                    key={check.id}
                    className="flex items-center justify-between px-5 py-3"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`w-2 h-2 rounded-full flex-shrink-0 ${
                          check.is_up ? 'bg-green-400' : 'bg-red-400'
                        }`}
                        aria-label={check.is_up ? 'Up' : 'Down'}
                      />
                      <span className="text-xs text-slate-500 tabular-nums">
                        {new Date(check.timestamp).toLocaleString()}
                      </span>
                    </div>
                    <div className="flex items-center gap-4 text-xs tabular-nums">
                      {check.status_code != null && (
                        <span
                          className={`font-medium ${
                            check.status_code < 400 ? 'text-green-600' : 'text-red-600'
                          }`}
                        >
                          {check.status_code}
                        </span>
                      )}
                      <span className="text-slate-400">
                        {check.response_time_ms != null ? `${check.response_time_ms}ms` : 'timeout'}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
