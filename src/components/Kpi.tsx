import type { ReactNode } from 'react'

export default function Kpi({ titulo, valor, nota, cor }: { titulo: ReactNode; valor: ReactNode; nota?: ReactNode; cor?: string }) {
  return (
    <div className="cartao px-[18px] py-4" style={cor ? { borderTop: `3px solid ${cor}` } : undefined}>
      <small className="text-apagado text-[13px] block">{titulo}</small>
      <b className="block text-[clamp(22px,3vw,30px)] font-bold mt-1 tabular-nums">{valor}</b>
      {nota && <span className="text-[13px] text-apagado">{nota}</span>}
    </div>
  )
}
