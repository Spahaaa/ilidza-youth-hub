import { Bar, BarChart, LabelList, XAxis, YAxis } from 'recharts'
import { ChartContainer } from '@/components/ui/chart'
import { useFormat } from '@/hooks/useFormat'

const ROW_HEIGHT = 52

interface StatusChartProps {
  title: string
  note?: string
  rows: { label: string; value: number }[] // label is already translated
}

// How many there are of each status. Every bar has its name and its number next to it, so it
// needs no axis, legend or tooltip. All bars have the same color, because they count the same thing.
export function StatusChart({ title, note, rows }: StatusChartProps) {
  const { formatNumber } = useFormat()
  return (
    <figure className="min-w-0 rounded-2xl border bg-card p-5 shadow-sm sm:p-6">
      <figcaption>
        <h3 className="text-xl">{title}</h3>
        {note && <p className="mt-1 text-sm text-pretty text-muted-foreground">{note}</p>}
      </figcaption>
      <div aria-hidden className="mt-4">
        <ChartContainer config={{}} className="aspect-auto w-full" style={{ height: rows.length * ROW_HEIGHT }}>
          <BarChart data={rows} layout="vertical" margin={{ left: 0, right: 44 }} accessibilityLayer={false}>
            <XAxis type="number" hide domain={[0, 'dataMax']} />
            <YAxis
              type="category"
              dataKey="label"
              width={118}
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 14, fill: 'var(--foreground)' }}
            />
            <Bar
              dataKey="value"
              fill="var(--primary)"
              barSize={22}
              radius={[0, 4, 4, 0]}
              minPointSize={1} // without any width, the chart would leave out the number 0
              isAnimationActive={false} // it would start again after every refresh
            >
              <LabelList
                dataKey="value"
                position="right"
                offset={10}
                formatter={(value) => formatNumber(Number(value))}
                style={{ fontSize: 18, fontWeight: 700, fill: 'var(--foreground)' }}
              />
            </Bar>
          </BarChart>
        </ChartContainer>
      </div>
      {/* The same numbers for screen readers. The div is needed, because a table ignores a small width. */}
      <div className="sr-only">
        <table>
          <caption>{title}</caption>
          <tbody>
            {rows.map(({ label, value }) => (
              <tr key={label}>
                <th scope="row">{label}</th>
                <td>{formatNumber(value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  )
}
