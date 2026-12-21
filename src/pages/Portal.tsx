import { Link } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { SISTEMAS } from '../lib/sistemas'
import { useDados } from '../lib/dados'
import { custoDoMes } from '../lib/calculos'
import { brl, mesCurto, rotuloPeriodo } from '../lib/formato'

export default function Portal() {
  const { relatorios } = useDados()
  const u = relatorios[0]
  const m = u ? custoDoMes(relatorios, u) : null
  return (
    <section>
      <h1 className="text-[28px] font-bold">Escolha um sistema</h1>
      <p className="text-apagado mt-1.5 mb-5">{SISTEMAS.length} sistemas liberados para você.</p>
      <div className="grid gap-4 grid-cols-[repeat(auto-fill,minmax(min(100%,330px),1fr))]">
        {SISTEMAS.map((s) => (
          <Link key={s.id} to={s.rota} className="cartao p-5 block hover:border-sky-400 transition-colors">
            <h3 className="flex items-center gap-2.5 text-[19px] font-bold uppercase mb-2.5">
              <s.icone className={s.cor} size={22} /> {s.nome}
            </h3>
            <p className="text-apagado">{s.descricao}</p>
            <div className="mt-3.5 text-sm flex gap-4 flex-wrap">
              {!u ? (
                <span className="text-apagado">Nenhum relatório anexado ainda.</span>
              ) : s.id === 'custo' ? (
                <>
                  <div><span className="text-apagado">{rotuloPeriodo(u.periodo)}</span><br />{brl(u.total)}</div>
                  {m != null && <div><span className="text-apagado">Só {mesCurto(u.periodo.fim)}</span><br />{brl(m)}</div>}
                </>
              ) : (
                <div><span className="text-apagado">Acumulado até {mesCurto(u.periodo.fim)}</span><br />{brl(u.total)}</div>
              )}
            </div>
          </Link>
        ))}
        <div className="cartao p-5 opacity-60 border-dashed">
          <h3 className="flex items-center gap-2.5 text-[19px] font-bold uppercase mb-2.5"><Plus className="text-apagado" size={22} /> Próximo sistema</h3>
          <p className="text-apagado">Espaço reservado para o próximo controle. Ele entra no painel geral junto com os outros.</p>
        </div>
      </div>
    </section>
  )
}
