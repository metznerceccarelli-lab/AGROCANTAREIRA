import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronDown, ChevronRight, Trash2, Upload } from 'lucide-react'
import { useDados } from '../lib/dados'
import { lerRelatorio, type RelatorioLido } from '../lib/leitorRelatorio'
import { agregar, anterior, custoDoMes, DIMENSOES } from '../lib/calculos'
import { brl, lerValor, mesAnterior, mesCurto, mesLongo, numBR, pct, r2, rotuloPeriodo } from '../lib/formato'
import { COR_TIPO, TIPOS_CUSTO, type Dimensao, type Linha } from '../lib/tipos'
import Kpi from '../components/Kpi'

const novoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
type Filtro = { cultura: string; etapa: string; fazenda: string; tipo: string; busca: string }
const SEM_FILTRO: Filtro = { cultura: '', etapa: '', fazenda: '', tipo: '', busca: '' }

export default function CustoProducao() {
  const { relatorios, carregando, linhasDe, salvarNovo, salvarLinhas, excluir } = useDados()
  const [relId, setRelId] = useState<string>('')
  const [linhas, setLinhas] = useState<Linha[] | null>(null)
  const [agrupar, setAgrupar] = useState<Dimensao>('cultura')
  const [filtro, setFiltro] = useState<Filtro>(SEM_FILTRO)
  const [limite, setLimite] = useState(100)
  const [abertos, setAbertos] = useState<Set<string>>(new Set())
  const [progresso, setProgresso] = useState('')
  const [lido, setLido] = useState<{ r: RelatorioLido; nome: string } | null>(null)
  const [confirmarExcluir, setConfirmarExcluir] = useState(false)
  const [aviso, setAviso] = useState('')
  const tabelaRef = useRef<HTMLDivElement>(null)
  const salvarTimer = useRef<number>()

  const rel = relatorios.find((r) => r.id === relId) || relatorios[0]
  useEffect(() => { if (rel && rel.id !== relId) setRelId(rel.id) }, [rel, relId])
  useEffect(() => {
    if (!rel) { setLinhas(null); return }
    let ativo = true
    setLinhas(null)
    linhasDe(rel.id).then((l) => ativo && setLinhas(l))
    return () => { ativo = false }
  }, [rel?.id, rel?.enviadoEm, linhasDe]) // eslint-disable-line react-hooks/exhaustive-deps

  // valores atuais (com edições) para os totais
  const g = useMemo(() => (linhas ? agregar(linhas) : null), [linhas])
  const total = g?.total ?? rel?.total ?? 0

  function editar(novas: Linha[]) {
    setLinhas(novas)
    window.clearTimeout(salvarTimer.current)
    salvarTimer.current = window.setTimeout(() => rel && salvarLinhas(rel.id, novas), 800)
  }
  function alterar(l: Linha, campo: keyof Linha, valor: string) {
    if (!linhas) return
    const n: Linha = { ...l }
    if (campo === 'valor') {
      const v = lerValor(valor)
      if (v === l.valor) return
      if (!l.manual) { if (n.valorOriginal == null) n.valorOriginal = l.valor; if (v === n.valorOriginal) delete n.valorOriginal }
      n.valor = v
    } else {
      const v = valor.trim()
      if ((l[campo] ?? '') === v) return
      ;(n as Record<string, unknown>)[campo] = v || undefined
    }
    editar(linhas.map((x) => (x.id === l.id ? n : x)))
  }

  async function anexar(f: File | undefined) {
    if (!f) return
    if (!/\.pdf$/i.test(f.name) && f.type !== 'application/pdf') { setAviso('Anexe o relatório em PDF, como sai do sistema.'); return }
    setAviso('')
    try {
      setProgresso('Preparando a leitura…')
      const r = await lerRelatorio(f, (p, t) => setProgresso(`Lendo página ${p} de ${t}…`))
      setProgresso('')
      if (!r.linhas.length || !r.periodo) { setAviso('Não encontrei lançamentos de custo nesse PDF. Ele é o Relatório Análise de Custo Agrícola?'); return }
      setLido({ r, nome: f.name })
    } catch (e) {
      console.error(e)
      setProgresso('')
      setAviso('Não consegui ler esse PDF. Tente baixar o relatório de novo do sistema.')
    }
  }
  async function gravarLido() {
    if (!lido?.r.periodo) return
    const { r, nome } = lido
    const id = r.periodo!.ini + '_' + r.periodo!.fim
    const novas: Linha[] = r.linhas.map((l) => ({
      id: novoId(), etapa: l.etapa, cultura: l.cultura, fazenda: l.fazenda, area: l.area,
      operacao: l.op, tipo: l.tipo, valor: r2(l.valor), detalhes: l.det.length ? l.det : undefined,
    }))
    setLido(null)
    setProgresso('Salvando…')
    await salvarNovo({ id, periodo: r.periodo!, empresa: r.empresa, safra: r.safra, area: r.area, totalOriginal: r.totais.Geral ?? r.total, nomeArquivo: nome, enviadoEm: new Date().toISOString() }, novas)
    setProgresso('')
    setRelId(id)
    setFiltro(SEM_FILTRO)
  }

  const filtradas = useMemo(() => {
    if (!linhas) return []
    const q = filtro.busca.toLowerCase()
    return linhas.filter((l) =>
      (!filtro.cultura || l.cultura === filtro.cultura) && (!filtro.etapa || l.etapa === filtro.etapa) &&
      (!filtro.fazenda || l.fazenda === filtro.fazenda) && (!filtro.tipo || l.tipo === filtro.tipo) &&
      (!q || [l.etapa, l.fazenda, l.operacao, l.obs, ...(l.detalhes || []).map((d) => d.n + ' ' + d.g)].join(' ').toLowerCase().includes(q)))
  }, [linhas, filtro])
  const unicos = (k: 'cultura' | 'etapa' | 'fazenda') =>
    [...new Set((linhas || []).filter((l) => k !== 'etapa' || !filtro.cultura || l.cultura === filtro.cultura).map((l) => l[k]))]
      .filter(Boolean).sort((a, b) => a.localeCompare(b, 'pt-BR', { numeric: true }))

  const areas = useMemo(() => {
    const a: Record<string, number> = {}
    if (!linhas || !['fazenda', 'etapa', 'cultura'].includes(agrupar)) return a
    const vis = new Set<string>()
    for (const l of linhas) {
      const k = l.etapa + '|' + l.fazenda
      if (vis.has(k)) continue
      vis.add(k)
      const n = l[agrupar as 'fazenda']
      a[n] = (a[n] || 0) + (l.area || 0)
    }
    return a
  }, [linhas, agrupar])

  const zonaAnexo = (
    <label
      className="block border-2 border-dashed border-linha rounded-xl p-5 text-center text-apagado text-sm cursor-pointer hover:border-sky-400 mb-4"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => { e.preventDefault(); anexar(e.dataTransfer.files?.[0]) }}
    >
      <input type="file" accept=".pdf,application/pdf" hidden onChange={(e) => { anexar(e.target.files?.[0]); e.target.value = '' }} />
      Arraste aqui o PDF do <b className="text-texto">Relatório Análise de Custo Agrícola</b> ou clique para escolher. O portal lê todas as páginas e confere com o Total Geral.
      {progresso && <p className="mt-2 text-texto">{progresso}</p>}
      {aviso && <p className="mt-2 text-red-400">{aviso}</p>}
    </label>
  )

  const ant = rel ? anterior(relatorios, rel) : undefined
  const mes = rel ? custoDoMes(relatorios, rel) : null
  const grupos = g ? Object.entries(g.agregado[agrupar]).sort((a, b) => b[1] - a[1]) : []
  const mxG = Math.max(1, ...grupos.map((x) => Math.abs(x[1])))
  const vistas = filtradas.slice(0, limite)

  return (
    <section>
      <div className="flex items-end gap-3 flex-wrap mb-5">
        <div>
          <h1 className="text-[clamp(26px,4vw,36px)] font-bold">Custo de produção</h1>
          <p className="text-apagado mt-1.5">
            {rel ? `${rel.empresa} · Safra ${rel.safra} · ${linhas?.length ?? rel.qtdLinhas} lançamentos` : carregando ? 'Carregando…' : 'Anexe o Relatório Análise de Custo Agrícola (PDF) de cada mês.'}
          </p>
        </div>
        {rel && (
          <div className="ml-auto flex gap-2 items-end flex-wrap">
            <label className="flex flex-col gap-1 text-[13px] text-apagado">Relatório
              <select className="campo" value={rel.id} onChange={(e) => { setRelId(e.target.value); setFiltro(SEM_FILTRO); setLimite(100) }}>
                {relatorios.map((r) => <option key={r.id} value={r.id}>{rotuloPeriodo(r.periodo)}</option>)}
              </select>
            </label>
            <label className="botao-pri cursor-pointer">
              <Upload size={18} /> Anexar relatório
              <input type="file" accept=".pdf,application/pdf" hidden onChange={(e) => { anexar(e.target.files?.[0]); e.target.value = '' }} />
            </label>
          </div>
        )}
      </div>

      {(!rel || progresso || aviso) && zonaAnexo}

      {rel && (
        <>
          <div className="grid gap-3 mb-4 grid-cols-[repeat(auto-fit,minmax(min(100%,230px),1fr))]">
            <Kpi titulo={`Custo total · ${rotuloPeriodo(rel.periodo)}`} valor={brl(total)}
              nota={g?.ajustes ? `${g.ajustes} valores ajustados à mão (relatório original: ${brl(rel.totalOriginal)})` : 'igual ao Total Geral do relatório'} />
            <Kpi titulo={`Custo só de ${mesLongo(rel.periodo.fim)}`} valor={mes != null ? brl(mes) : '—'}
              nota={mes != null ? (rel.periodo.ini === rel.periodo.fim ? 'relatório mensal' : `diferença para o acumulado até ${mesCurto(ant!.periodo.fim)}`) : `anexe o acumulado até ${mesCurto(mesAnterior(rel.periodo.fim))} para calcular`} />
            <Kpi titulo="Custo por hectare" valor={rel.area ? brl(total / rel.area) : '—'} nota={rel.area ? rel.area.toLocaleString('pt-BR') + ' ha no relatório' : ''} />
          </div>
          <div className="grid gap-3 mb-5 grid-cols-[repeat(auto-fit,minmax(min(100%,220px),1fr))]">
            {TIPOS_CUSTO.map((t) => <Kpi key={t} cor={COR_TIPO[t]} titulo={t} valor={brl(g?.agregado.tipo[t] || 0)} nota={pct(g?.agregado.tipo[t] || 0, total) + ' do total'} />)}
          </div>

          <div className="cartao p-5 mb-4">
            <h2 className="text-lg font-bold mb-3">Resumo</h2>
            <div className="flex gap-1.5 flex-wrap mb-3">
              {DIMENSOES.map(([k, n]) => (
                <button key={k} type="button" onClick={() => setAgrupar(k)}
                  className={'min-h-[38px] px-3 rounded-full border text-sm ' + (agrupar === k ? 'bg-sky-400 border-sky-400 text-sky-950 font-semibold' : 'border-linha')}>{n}</button>
              ))}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full tabular-nums">
                <thead><tr className="text-[13px] text-apagado border-b border-linha">
                  <th className="text-left font-medium p-2">{DIMENSOES.find((d) => d[0] === agrupar)![1]}</th>
                  <th className="text-right font-medium p-2">Custo</th><th className="text-right font-medium p-2">Custo/ha</th><th className="text-right font-medium p-2">%</th>
                </tr></thead>
                <tbody>
                  {grupos.map(([n, v]) => (
                    <tr key={n} className="border-b border-linha cursor-pointer hover:bg-cartao2" onClick={() => {
                      setFiltro(agrupar === 'operacao' ? { ...SEM_FILTRO, busca: n } : { ...SEM_FILTRO, [agrupar]: n })
                      setLimite(100); tabelaRef.current?.scrollIntoView({ behavior: 'smooth' })
                    }}>
                      <td className="p-2">{n}<div className="h-2 bg-cartao2 rounded mt-1 overflow-hidden"><i className="block h-full bg-sky-400" style={{ width: `${(Math.abs(v) / mxG) * 100}%` }} /></div></td>
                      <td className="p-2 text-right">{brl(v)}</td>
                      <td className="p-2 text-right">{areas[n] ? brl(v / areas[n]) : '—'}</td>
                      <td className="p-2 text-right">{pct(v, total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-[13px] text-apagado mt-2.5">Clique numa linha para ver os lançamentos dela logo abaixo.</p>
          </div>

          <div className="cartao p-5" ref={tabelaRef}>
            <div className="flex gap-2 flex-wrap items-center mb-3">
              <h2 className="text-lg font-bold flex-1">Lançamentos</h2>
              <button type="button" className="botao" onClick={() => { setFiltro(SEM_FILTRO); setLimite(100) }}>Limpar filtros</button>
              <button type="button" className="botao-pri" onClick={() => {
                if (!linhas) return
                setFiltro(SEM_FILTRO)
                editar([{ id: novoId(), etapa: 'Lançamento manual', cultura: 'Geral', fazenda: '', area: 0, operacao: '', tipo: 'Outros custos', valor: 0, manual: true }, ...linhas])
              }}>+ Lançamento manual</button>
            </div>
            <div className="grid gap-2 mb-3 grid-cols-[repeat(auto-fit,minmax(min(100%,170px),1fr))]">
              <select className="campo" value={filtro.cultura} onChange={(e) => setFiltro({ ...filtro, cultura: e.target.value, etapa: '' })}><option value="">Cultura: todas</option>{unicos('cultura').map((v) => <option key={v}>{v}</option>)}</select>
              <select className="campo" value={filtro.etapa} onChange={(e) => setFiltro({ ...filtro, etapa: e.target.value })}><option value="">Etapa: todas</option>{unicos('etapa').map((v) => <option key={v}>{v}</option>)}</select>
              <select className="campo" value={filtro.fazenda} onChange={(e) => setFiltro({ ...filtro, fazenda: e.target.value })}><option value="">Fazenda: todas</option>{unicos('fazenda').map((v) => <option key={v}>{v}</option>)}</select>
              <select className="campo" value={filtro.tipo} onChange={(e) => setFiltro({ ...filtro, tipo: e.target.value })}><option value="">Tipo: todos</option>{TIPOS_CUSTO.map((v) => <option key={v}>{v}</option>)}</select>
              <input className="campo" type="search" placeholder="Buscar operação, máquina, insumo…" value={filtro.busca} onChange={(e) => setFiltro({ ...filtro, busca: e.target.value })} />
            </div>
            {!linhas ? <p className="text-apagado text-center py-6">Carregando lançamentos…</p> : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm tabular-nums">
                  <thead><tr className="text-[13px] text-apagado border-b border-linha">
                    {['Etapa', 'Fazenda', 'Operação', 'Tipo'].map((h) => <th key={h} className="text-left font-medium p-2">{h}</th>)}
                    <th className="text-right font-medium p-2">Custo (R$)</th><th className="text-left font-medium p-2">Observação</th><th />
                  </tr></thead>
                  <tbody>
                    {vistas.map((l) => (
                      <LinhaTabela key={l.id} l={l} aberto={abertos.has(l.id)}
                        onAbrir={() => { const s = new Set(abertos); s.has(l.id) ? s.delete(l.id) : s.add(l.id); setAbertos(s) }}
                        onAlterar={(c, v) => alterar(l, c, v)}
                        onVoltar={() => editar(linhas.map((x) => (x.id === l.id ? { ...x, valor: x.valorOriginal!, valorOriginal: undefined } : x)))}
                        onApagar={() => editar(linhas.filter((x) => x.id !== l.id))} />
                    ))}
                    {!vistas.length && <tr><td colSpan={7} className="text-center text-apagado py-6">Nenhum lançamento com esses filtros.</td></tr>}
                  </tbody>
                  <tfoot><tr className="font-bold">
                    <td colSpan={4} className="p-2">{filtradas.length === linhas.length ? `Total (${linhas.length} lançamentos)` : `Total filtrado (${filtradas.length} de ${linhas.length})`}</td>
                    <td className="p-2 text-right">{brl(filtradas.reduce((s, l) => s + l.valor, 0))}</td><td colSpan={2} />
                  </tr></tfoot>
                </table>
              </div>
            )}
            {filtradas.length > limite && <div className="flex justify-center mt-3"><button type="button" className="botao" onClick={() => setLimite(limite + 200)}>Mostrar mais ({filtradas.length - limite} restantes)</button></div>}
            <div className="flex justify-end mt-4">
              <button type="button" className="botao text-red-300" onClick={() => setConfirmarExcluir(true)}><Trash2 size={16} /> Excluir este relatório</button>
            </div>
          </div>
        </>
      )}

      {lido && (
        <Janela titulo="Conferir relatório" onFechar={() => setLido(null)} acao={relatorios.some((r) => r.id === lido.r.periodo!.ini + '_' + lido.r.periodo!.fim) ? 'Substituir' : 'Salvar'} onAcao={gravarLido}>
          <Conferencia r={lido.r} existe={relatorios.some((r) => r.id === lido.r.periodo!.ini + '_' + lido.r.periodo!.fim)} />
        </Janela>
      )}
      {confirmarExcluir && rel && (
        <Janela titulo="Excluir relatório" onFechar={() => setConfirmarExcluir(false)} acao="Excluir" onAcao={async () => { setConfirmarExcluir(false); await excluir(rel.id); setRelId('') }}>
          <p>Excluir o relatório de <b>{rotuloPeriodo(rel.periodo)}</b>? Os lançamentos e ajustes feitos nele saem do painel. Isso não pode ser desfeito.</p>
        </Janela>
      )}
    </section>
  )
}

function LinhaTabela({ l, aberto, onAbrir, onAlterar, onVoltar, onApagar }: {
  l: Linha; aberto: boolean; onAbrir: () => void; onAlterar: (c: keyof Linha, v: string) => void; onVoltar: () => void; onApagar: () => void
}) {
  const ed = (c: keyof Linha, ph: string) => (
    <input key={String(l[c] ?? '')} defaultValue={String(l[c] ?? '')} placeholder={ph} aria-label={ph}
      className="w-full min-h-[40px] bg-transparent border border-transparent hover:border-linha focus:border-sky-400 focus:bg-cartao2 rounded-lg px-2 outline-none"
      onBlur={(e) => onAlterar(c, e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()} />
  )
  return (
    <>
      <tr className="border-b border-linha align-middle">
        <td className="p-1.5 max-w-[260px]">{l.manual ? ed('etapa', 'Etapa') : l.etapa}<small className="block text-apagado text-xs">{l.cultura}</small></td>
        <td className="p-1.5 max-w-[220px]">{l.manual ? ed('fazenda', 'Fazenda') : l.fazenda}</td>
        <td className="p-1.5 max-w-[260px]">{l.manual ? ed('operacao', 'Descrição') : l.operacao}</td>
        <td className="p-1.5">{l.manual
          ? <select className="campo min-h-[40px]" value={l.tipo} onChange={(e) => onAlterar('tipo', e.target.value)}>{TIPOS_CUSTO.map((t) => <option key={t}>{t}</option>)}</select>
          : l.tipo}</td>
        <td className="p-1.5 text-right min-w-[130px]">
          <input key={l.valor} defaultValue={numBR(l.valor)} inputMode="decimal" aria-label="Custo"
            className="w-full min-h-[40px] text-right bg-transparent border border-transparent hover:border-linha focus:border-sky-400 focus:bg-cartao2 rounded-lg px-2 outline-none"
            onBlur={(e) => { onAlterar('valor', e.target.value); e.target.value = numBR(lerValor(e.target.value)) }}
            onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()} />
          {l.valorOriginal != null && <span className="block text-xs text-amber-400">era {brl(l.valorOriginal)} <button type="button" className="underline text-sky-400" onClick={onVoltar}>voltar</button></span>}
        </td>
        <td className="p-1.5">{ed('obs', 'Observação')}</td>
        <td className="p-1.5">
          {l.manual
            ? <button type="button" aria-label="Apagar" className="w-10 h-10 grid place-items-center rounded-lg text-apagado hover:text-red-400" onClick={onApagar}><Trash2 size={18} /></button>
            : l.detalhes?.length
              ? <button type="button" aria-label="Ver detalhes" className="w-10 h-10 grid place-items-center rounded-lg text-apagado hover:text-texto" onClick={onAbrir}>{aberto ? <ChevronDown size={18} /> : <ChevronRight size={18} />}</button>
              : null}
        </td>
      </tr>
      {aberto && l.detalhes && (
        <tr className="bg-cartao2 text-[13px]"><td colSpan={7} className="p-2">
          <ul className="list-disc pl-5">
            {l.detalhes.map((d, i) => (
              <li key={i}>{d.g && d.g + ' · '}<b>{d.n}</b>{d.q != null && ` · ${d.q.toLocaleString('pt-BR')} ${d.u}/ha a ${brl(d.vu || 0)}`}: {brl(d.v)}</li>
            ))}
          </ul>
        </td></tr>
      )}
    </>
  )
}

function Conferencia({ r, existe }: { r: RelatorioLido; existe: boolean }) {
  const porTipo: Record<string, number> = {}
  for (const l of r.linhas) porTipo[l.tipo] = (porTipo[l.tipo] || 0) + l.valor
  const tg = r.totais.Geral
  const ok = tg != null && Math.abs(tg - r.total) < 1
  return (
    <div>
      <p className="mb-3"><b>{r.empresa}</b><br />Período: <b>{rotuloPeriodo(r.periodo!)}</b> · Safra {r.safra}</p>
      <table className="w-full tabular-nums text-sm"><tbody>
        {TIPOS_CUSTO.map((t) => <tr key={t} className="border-b border-linha"><td className="p-1.5">{t}</td><td className="p-1.5 text-right">{brl(porTipo[t] || 0)}</td></tr>)}
        <tr className="border-b border-linha font-bold"><td className="p-1.5">Total lido</td><td className="p-1.5 text-right">{brl(r.total)}</td></tr>
        <tr><td className="p-1.5">Total Geral do relatório</td><td className="p-1.5 text-right">{tg != null ? brl(tg) : 'não encontrado'}</td></tr>
      </tbody></table>
      <p className={'mt-3 ' + (ok ? 'text-green-400' : 'text-red-400')}>{ok ? '✓ Os valores lidos batem com o Total Geral do relatório.' : 'Atenção: a soma lida não bate com o Total Geral. Confira antes de salvar.'}</p>
      <p className="text-[13px] text-apagado mt-2">{r.linhas.length} lançamentos em {new Set(r.linhas.map((l) => l.etapa)).size} etapas e {new Set(r.linhas.map((l) => l.fazenda)).size} fazendas.</p>
      {existe && <p className="text-red-400 mt-2">Já existe um relatório desse período. Salvar vai substituí-lo, e os ajustes feitos à mão nele serão perdidos.</p>}
    </div>
  )
}

function Janela({ titulo, children, acao, onAcao, onFechar }: { titulo: string; children: React.ReactNode; acao: string; onAcao: () => void; onFechar: () => void }) {
  return (
    <div className="fixed inset-0 bg-black/60 grid place-items-center z-20 p-4" onClick={onFechar}>
      <div className="cartao w-[min(720px,94vw)] max-h-[88vh] flex flex-col" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <h2 className="text-lg font-bold px-5 py-4 border-b border-linha">{titulo}</h2>
        <div className="px-5 py-4 overflow-auto">{children}</div>
        <div className="px-5 py-3 border-t border-linha flex gap-2 justify-end">
          <button type="button" className="botao" onClick={onFechar}>Cancelar</button>
          <button type="button" className="botao-pri" onClick={onAcao}>{acao}</button>
        </div>
      </div>
    </div>
  )
}
