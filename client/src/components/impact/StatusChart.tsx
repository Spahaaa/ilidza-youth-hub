import { useFormat } from '@/hooks/useFormat'

interface StatusChartProps {
  title: string
  note?: string
  rows: { label: string; value: number }[] // label is already translated
}

// How many there are of each status, as bars. The longest bar has the full width.
export function StatusChart({ title, note, rows }: StatusChartProps) {
  const { formatNumber } = useFormat()
  const highest = Math.max(1, ...rows.map((row) => row.value)) // at least 1: we divide by it
  return (
    <section className="min-w-0 rounded-2xl border bg-card p-5 shadow-sm sm:p-6">
      <h3 className="text-xl">{title}</h3>
      {note && <p className="mt-1 text-sm text-pretty text-muted-foreground">{note}</p>}
      <dl className="mt-6 space-y-7">
        {rows.map(({ label, value }) => (
          <div key={label} className="flex items-center gap-3">
            <dt className="w-26 shrink-0 text-right text-sm">{label}</dt>
            <dd className="flex flex-1 items-center gap-2.5 text-lg leading-none font-bold tabular-nums">
              <span className="h-5.5 min-w-px rounded-r bg-primary" style={{ width: `${(value / highest) * 90}%` }} />
              {formatNumber(value)}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
