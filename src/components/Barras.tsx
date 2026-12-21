import { brlCurto } from '../lib/formato'

export default function Barras({ dados, limite, cores }: { dados: Record<string, number> | null | undefined; limite?: number; cores?: Record<string, string> }) {
  const e = Object.entries(dados || {}).filter((x) => x[1]).sort((a, b) => b[1] - a[1]).slice(0, limite || 99)
  const mx = Math.max(1, ...e.map((x) => Math.abs(x[1])))
  if (!e.length) return <p className="text-apagado text-center py-3">Sem dados.</p>
  return (
    <div className="grid gap-2.5">
      {e.map(([k, v]) => (
        <div key={k} className="grid grid-cols-[minmax(0,9em)_minmax(0,1fr)_auto] gap-2.5 items-center text-sm">
          <span title={k}>{k}</span>
          <div className="h-3.5 bg-cartao2 rounded-full overflow-hidden">
            <i className="block h-full rounded-full" style={{ width: `${(Math.abs(v) / mx) * 100}%`, background: cores?.[k] || '#22c55e' }} />
          </div>
          <b className="tabular-nums font-semibold">{brlCurto(v)}</b>
        </div>
      ))}
    </div>
  )
}
