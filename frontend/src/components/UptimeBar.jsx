/**
 * UptimeBar — renders up to `checks` as tiny colored blocks.
 * Green = up, Red = down.
 */
export default function UptimeBar({ checks = [], maxBlocks = 90 }) {
  // Take only the most recent maxBlocks
  const blocks = checks.slice(-maxBlocks)
  // Pad with gray placeholders on the left if fewer than maxBlocks
  const pad = maxBlocks - blocks.length

  return (
    <div className="flex items-center gap-px" aria-label="Uptime history" role="img">
      {Array.from({ length: pad }).map((_, i) => (
        <span key={`pad-${i}`} className="w-1 h-4 rounded-sm bg-slate-100 flex-shrink-0" />
      ))}
      {blocks.map((check, i) => (
        <span
          key={check.id ?? i}
          title={
            check.timestamp
              ? `${new Date(check.timestamp).toLocaleString()} — ${
                  check.is_up
                    ? `${check.response_time_ms ?? '?'}ms`
                    : `Down (${check.status_code ?? 'timeout'})`
                }`
              : undefined
          }
          className={`w-1 h-4 rounded-sm flex-shrink-0 ${check.is_up ? 'bg-green-400' : 'bg-red-400'}`}
        />
      ))}
    </div>
  )
}
