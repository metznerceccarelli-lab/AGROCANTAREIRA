/**
 * Lê o PDF "Relatório Análise de Custo Agrícola" (sistema da fazenda) e devolve
 * uma linha por Etapa × Propriedade × Operação × Tipo de custo, com o detalhe
 * (pessoas, máquinas, insumos) de cada uma. Confere a soma com o Total Geral.
 */
import * as pdfjs from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.js?url'
import { r2, type Periodo } from './formato'

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl

export type Detalhe = { n: string; g: string; v: number; q?: number; u?: string; vu?: number }
export type LinhaLida = {
  etapa: string; cultura: string; fazenda: string; area: number
  op: string; tipo: string; valor: number; det: Detalhe[]
}
export type RelatorioLido = {
  empresa: string; safra: string; periodo: Periodo | null; area: number | null
  linhas: LinhaLida[]; totais: Record<string, number>; total: number; avisos: string[]
}

const ehNum = (s: string) => /^-?[\d.]+,\d+%?$/.test(s)
const val = (s: string) => parseFloat(s.replace(/\./g, '').replace(',', '.').replace('%', ''))
const TIPOS: Record<string, string> = {
  'Mão de Obra': 'Mão de obra', 'Maquinários': 'Maquinários', Insumo: 'Insumos', Insumos: 'Insumos', 'Outros Custos': 'Outros custos',
}
const MES: Record<string, number> = { jan: 1, fev: 2, mar: 3, abr: 4, mai: 5, jun: 6, jul: 7, ago: 8, set: 9, out: 10, nov: 11, dez: 12 }

async function linhasDoPdf(dados: ArrayBuffer, progresso?: (p: number, t: number) => void) {
  const pdf = await pdfjs.getDocument({ data: new Uint8Array(dados), isEvalSupported: false }).promise
  const out: string[][] = []
  for (let p = 1; p <= pdf.numPages; p++) {
    const pg = await pdf.getPage(p)
    const t = await pg.getTextContent()
    const rows = new Map<number, { x: number; s: string }[]>()
    for (const it of t.items) {
      if (!('str' in it)) continue
      const s = it.str.trim()
      if (!s) continue
      const y = Math.round(it.transform[5])
      let k = [...rows.keys()].find((z) => Math.abs(z - y) <= 2)
      if (k == null) { k = y; rows.set(k, []) }
      rows.get(k)!.push({ x: it.transform[4], s })
    }
    for (const y of [...rows.keys()].sort((a, b) => b - a)) out.push(rows.get(y)!.sort((a, b) => a.x - b.x).map((i) => i.s))
    progresso?.(p, pdf.numPages)
    pg.cleanup()
  }
  return out
}

function separar(tk: string[]) {
  let i = tk.length
  while (i > 0 && (ehNum(tk[i - 1]) || tk[i - 1] === 'Ha' || (/^[A-Z]{1,3}$/.test(tk[i - 1]) && ehNum(tk[i - 2] || '')))) i--
  return { txt: tk.slice(0, i), nums: tk.slice(i).filter(ehNum).map(val), resto: tk.slice(i) }
}

function interpretar(linhas: string[][]): RelatorioLido {
  const r: RelatorioLido = { empresa: '', safra: '', periodo: null, area: null, linhas: [], totais: {}, total: 0, avisos: [] }
  let etapa: { nome: string; cultura: string; area: number } | null = null
  let prop: { nome: string; area: number } | null = null
  let op: string | null = null
  let tipo: string | null = null
  let grupo = ''
  let fim = false
  let atual: LinhaLida | null = null
  for (const tk of linhas) {
    const j = tk.join(' ')
    if (!r.periodo) {
      const m = j.match(/(\w{3})\/(\d{4})\s*-\s*(\w{3})\/(\d{4})/)
      if (m && MES[m[1].toLowerCase()] && MES[m[3].toLowerCase()])
        r.periodo = { ini: m[2] + '-' + String(MES[m[1].toLowerCase()]).padStart(2, '0'), fim: m[4] + '-' + String(MES[m[3].toLowerCase()]).padStart(2, '0') }
    }
    if (!r.empresa && tk[0] === 'Empresa:') r.empresa = tk.slice(1).filter((s) => !/\//.test(s)).join(' ').replace(/^\d+\s*/, '')
    const tm = j.match(/^Total (?:de )?(.+?)\.{3,}\s*:?\s*(-?[\d.]+,\d+)$/)
    if (tm) { r.totais[tm[1].trim()] = val(tm[2]); continue }
    if (fim) { if (tk[0] === 'Total Área') r.area = tk.filter(ehNum).map(val)[0] ?? null; continue }
    if (tk[0] === 'Etapa' && tk.includes('Área (Ha)')) { fim = true; continue }
    if (/^(Relatório|Empresa:|ARSC|Página)/.test(tk[0]) || tk.includes('Custo/Ha Proj.') || tk.includes('Página:')) continue
    if (tk[0] === 'Safra:') { r.safra = tk[1] || ''; continue }
    if (tk[0] === 'Etapa:') {
      const { txt, nums } = separar(tk.slice(1))
      const nome = txt.join(' ')
      const c = (nome.match(/\(([^)]+)\)\s*$/) || [])[1] || 'Geral'
      etapa = { nome, cultura: c.charAt(0) + c.slice(1).toLowerCase(), area: nums[0] }
      prop = null; op = null; tipo = null
      continue
    }
    if (tk[0] === 'Prop:') {
      const { txt, nums } = separar(tk.slice(1))
      const t = txt.join(' ')
      const m = t.match(/^(\d+)\s*-\s*(\d+)\s+(.*)$/)
      prop = { nome: (m ? m[3] : t).trim(), area: nums[0] }
      op = null; tipo = null
      continue
    }
    if (tk[0] === 'Op:') { op = separar(tk.slice(1)).txt.join(' '); tipo = null; continue }
    if (TIPOS[tk[0]] && tk.slice(1).some(ehNum)) {
      const { nums } = separar(tk)
      tipo = TIPOS[tk[0]]; grupo = ''
      if (!etapa || !op) { r.avisos.push('Linha fora de lugar: ' + j); continue }
      atual = { etapa: etapa.nome, cultura: etapa.cultura, fazenda: prop ? prop.nome : 'Sem propriedade', area: prop ? prop.area : etapa.area, op, tipo, valor: nums[nums.length - 1], det: [] }
      r.linhas.push(atual)
      continue
    }
    if (atual && tipo) {
      const { txt, nums, resto } = separar(tk)
      if (!txt.length) continue
      const n = txt.join(' ')
      if (!nums.length) { grupo = n; continue }
      atual.det.push(nums.length > 2
        ? { n, g: grupo, q: nums[0], u: resto.find((z) => !ehNum(z)) || '', vu: nums[1], v: nums[nums.length - 1] }
        : { n, g: grupo, v: nums[nums.length - 1] })
    }
  }
  r.total = r2(r.linhas.reduce((s, x) => s + x.valor, 0))
  if (r.totais.Geral != null && Math.abs(r.totais.Geral - r.total) > 1)
    r.avisos.push(`A soma lida (${r.total}) difere do Total Geral do relatório (${r.totais.Geral}).`)
  return r
}

export async function lerRelatorio(arquivo: File, progresso?: (p: number, t: number) => void) {
  return interpretar(await linhasDoPdf(await arquivo.arrayBuffer(), progresso))
}
