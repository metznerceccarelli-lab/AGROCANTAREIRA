import { mesAnterior, r2 } from './formato'
import type { Agregado, Dimensao, Linha, Relatorio } from './tipos'

export const DIMENSOES: [Dimensao, string][] = [
  ['cultura', 'Cultura'], ['etapa', 'Etapa'], ['fazenda', 'Fazenda'], ['operacao', 'Operação'], ['tipo', 'Tipo de custo'],
]

export function agregar(linhas: Linha[]) {
  const agregado: Agregado = { cultura: {}, etapa: {}, fazenda: {}, operacao: {}, tipo: {} }
  let total = 0
  let ajustes = 0
  for (const l of linhas) {
    total += l.valor
    if (l.valorOriginal != null) ajustes++
    for (const [d] of DIMENSOES) {
      const k = (l[d] as string) || '—'
      agregado[d][k] = r2((agregado[d][k] || 0) + l.valor)
    }
  }
  return { total: r2(total), agregado, ajustes }
}

export const ordenar = (rels: Relatorio[]) =>
  [...rels].sort((a, b) => b.periodo.fim.localeCompare(a.periodo.fim) || a.periodo.ini.localeCompare(b.periodo.ini))

/** Relatório acumulado do mês anterior (mesmo início), usado para achar o custo só do mês. */
export const anterior = (rels: Relatorio[], r: Relatorio) =>
  rels.find((x) => x.periodo.ini === r.periodo.ini && x.periodo.fim === mesAnterior(r.periodo.fim))

/** Custo só do último mês do relatório. null quando falta o relatório do mês anterior. */
export function custoDoMes(rels: Relatorio[], r: Relatorio): number | null {
  if (r.periodo.ini === r.periodo.fim) return r.total
  const p = anterior(rels, r)
  return p ? r2(r.total - p.total) : null
}
export function custoDoMesPor(rels: Relatorio[], r: Relatorio, d: Dimensao): Record<string, number> | null {
  if (r.periodo.ini === r.periodo.fim) return r.agregado[d]
  const p = anterior(rels, r)
  if (!p) return null
  const o: Record<string, number> = {}
  for (const k of new Set([...Object.keys(r.agregado[d]), ...Object.keys(p.agregado[d])]))
    o[k] = r2((r.agregado[d][k] || 0) - (p.agregado[d][k] || 0))
  return o
}
