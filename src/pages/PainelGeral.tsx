import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useDados } from '../lib/dados'
import { custoDoMes, custoDoMesPor } from '../lib/calculos'
import { brl, brlCurto, MESES, MESES_LONGOS, mesAnterior, mesCurto, mesLongo, pct, rotuloPeriodo } from '../lib/formato'
import { SISTEMAS } from '../lib/sistemas'
import { COR_TIPO } from '../lib/tipos'
import Kpi from '../components/Kpi'
import Barras from '../components/Barras'

export default function PainelGeral() {
  const { relatorios } = useDados()
  const anos = useMemo(() => {
    const a = [...new Set(relatorios.map((r) => r.periodo.fim.slice(0, 4)))].sort().reverse()
    return a.length ? a : [String(new Date().getFullYear())]
  }, [relatorios])
  const [anoSel, setAno] = useState('')
  const ano = anos.includes(anoSel) ? anoSel : anos[0]
  const [mesSel, setMes] = useState('')

  const doAno = relatorios.filter((r) => r.periodo.fim.startsWith(ano))
  const ult = doAno.find((r) => r.periodo.ini === ano + '-01') || doAno[0]

  const cab = (
    <div className="flex items-end gap-3 flex-wrap mb-5">
      <div>
        <h1 className="text-[clamp(26px,4vw,36px)] font-bold">{ult ? `Custo de produção ${ano}: ${brlCurto(ult.total)} até ${mesCurto(ult.periodo.fim)}` : 'Painel geral'}</h1>
        <p className="text-apagado mt-1.5">{ult ? `${ult.empresa} · relatório ${rotuloPeriodo(ult.periodo)}` : 'Resumo de todos os sistemas do portal.'}</p>
      </div>
      <label className="ml-auto flex flex-col gap-1 text-[13px] text-apagado">Ano
        <select className="campo" value={ano} onChange={(e) => { setAno(e.target.value); setMes('') }}>{anos.map((a) => <option key={a}>{a}</option>)}</select>
      </label>
    </div>
  )
  if (!ult) return <section>{cab}<div className="cartao p-8 text-center text-apagado">Anexe o primeiro relatório no <Link to="/custo" className="text-sky-400 underline">Custo de produção</Link> para ver os gráficos.</div></section>

  const meses = Array.from({ length: 12 }, (_, i) => {
    const m = ano + '-' + String(i + 1).padStart(2, '0')
    const r = doAno.find((x) => x.periodo.fim === m && x.periodo.ini === ult.periodo.ini) || doAno.find((x) => x.periodo.ini === m && x.periodo.fim === m)
    return { m, r, v: r ? custoDoMes(relatorios, r) : null }
  })
  const mes = mesSel.startsWith(ano) ? mesSel : ult.periodo.fim
  const sm = meses.find((x) => x.m === mes)
  const comMes = meses.filter((x) => x.v != null)
  const mx = Math.max(1, ...comMes.map((x) => Math.abs(x.v!)))
  const cult = Object.entries(ult.agregado.cultura).sort((a, b) => b[1] - a[1])[0]
  const qtdMeses = +ult.periodo.fim.slice(5) - +ult.periodo.ini.slice(5) + 1
  const porCulturaMes = sm?.r && sm.v != null ? custoDoMesPor(relatorios, sm.r, 'cultura') : null

  return (
    <section>
      {cab}
      <div className="grid gap-3 mb-4 grid-cols-[repeat(auto-fit,minmax(min(100%,210px),1fr))]">
        <Kpi titulo="Acumulado no ano" valor={brl(ult.total)} nota={rotuloPeriodo(ult.periodo)} />
        <Kpi titulo="Custo por hectare" valor={ult.area ? brl(ult.total / ult.area) : '—'} nota={ult.area ? ult.area.toLocaleString('pt-BR') + ' ha' : ''} />
        {sm?.v != null
          ? <Kpi titulo={`Custo de ${mesLongo(mes)}`} valor={brl(sm.v)} />
          : <Kpi titulo="Média por mês" valor={brl(ult.total / qtdMeses)} nota="média do acumulado; o custo de cada mês aparece quando houver o relatório do mês anterior" />}
        <Kpi titulo="Maior cultura" valor={cult?.[0] ?? '—'} nota={cult ? `${brl(cult[1])} · ${pct(cult[1], ult.total)}` : ''} />
      </div>

      <div className="cartao p-5 mb-4">
        <h2 className="text-lg font-bold mb-3">Custo de cada mês</h2>
        <div className="flex items-end gap-1.5 h-[230px] pt-6">
          {meses.map((x, i) => (
            <button key={x.m} type="button" onClick={() => setMes(x.m)} aria-label={`${MESES_LONGOS[i]}: ${x.v != null ? brl(x.v) : 'sem dado'}`}
              className="flex-1 flex flex-col items-center justify-end h-full gap-1.5">
              <i className={'relative block w-full max-w-[46px] rounded-t-md min-h-[2px] ' + (x.m === mes ? 'bg-green-500' : 'bg-sky-400')}
                style={{ height: `${x.v != null ? (Math.abs(x.v) / mx) * 100 : 0}%` }}>
                {x.v != null && <span className="hidden sm:block absolute bottom-full left-1/2 -translate-x-1/2 text-[11px] text-apagado whitespace-nowrap pb-0.5 not-italic">{brlCurto(x.v)}</span>}
              </i>
              <small className="text-xs text-apagado">{MESES[i]}</small>
            </button>
          ))}
        </div>
        <p className="text-[13px] text-apagado mt-2.5">
          {comMes.length ? 'Clique num mês para ver as culturas só dele.' : `Ainda não dá para separar mês a mês: anexe também o relatório acumulado até ${mesCurto(mesAnterior(ult.periodo.fim))}. Abaixo, o acumulado.`}
        </p>
      </div>

      <div className="grid gap-4 mb-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="cartao p-5"><h2 className="text-lg font-bold mb-3">{porCulturaMes ? `Por cultura em ${mesLongo(mes)}` : 'Por cultura (acumulado)'}</h2><Barras dados={porCulturaMes || ult.agregado.cultura} /></div>
        <div className="cartao p-5"><h2 className="text-lg font-bold mb-3">Por tipo de custo</h2><Barras dados={ult.agregado.tipo} cores={COR_TIPO} /></div>
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="cartao p-5"><h2 className="text-lg font-bold mb-3">Maiores etapas</h2><Barras dados={ult.agregado.etapa} limite={8} /></div>
        <div className="cartao p-5">
          <h2 className="text-lg font-bold mb-3">Maiores fazendas</h2><Barras dados={ult.agregado.fazenda} limite={8} />
          <h2 className="text-lg font-bold mt-6 mb-2">Resumo por sistema</h2>
          <table className="w-full tabular-nums text-sm"><tbody>
            {SISTEMAS.filter((s) => s.somaNoPainel).map((s) => <tr key={s.id} className="border-b border-linha"><td className="p-1.5">{s.nome}</td><td className="p-1.5 text-right">{brl(ult.total)}</td></tr>)}
            <tr className="font-bold"><td className="p-1.5">Total geral</td><td className="p-1.5 text-right">{brl(ult.total)}</td></tr>
          </tbody></table>
        </div>
      </div>
    </section>
  )
}
