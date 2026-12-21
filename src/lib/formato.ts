export const r2 = (n: number) => Math.round((Number(n) || 0) * 100) / 100
export const brl = (n: number) => (Number(n) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
export const brlCurto = (n: number) => {
  const a = Math.abs(n)
  if (a >= 1e6) return 'R$ ' + (n / 1e6).toLocaleString('pt-BR', { maximumFractionDigits: 2 }) + ' mi'
  if (a >= 1e3) return 'R$ ' + (n / 1e3).toLocaleString('pt-BR', { maximumFractionDigits: 0 }) + ' mil'
  return brl(n)
}
export const numBR = (n: number) => (Number(n) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
export const pct = (a: number, b: number) => (b ? ((a / b) * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + '%' : '—')
export const lerValor = (s: string) => {
  let t = String(s).replace(/[^\d,.-]/g, '')
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.')
  else if ((t.match(/\./g) || []).length > 1) t = t.replace(/\./g, '')
  const n = parseFloat(t)
  return isFinite(n) ? r2(n) : 0
}
export const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
export const MESES_LONGOS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
export const mesCurto = (m: string) => MESES[+m.slice(5) - 1] + '/' + m.slice(0, 4)
export const mesLongo = (m: string) => MESES_LONGOS[+m.slice(5) - 1] + ' de ' + m.slice(0, 4)
export const mesAnterior = (m: string) => {
  let [a, b] = m.split('-').map(Number)
  b--
  if (!b) { b = 12; a-- }
  return a + '-' + String(b).padStart(2, '0')
}
export type Periodo = { ini: string; fim: string }
export const rotuloPeriodo = (p: Periodo) =>
  p.ini === p.fim ? mesLongo(p.fim) : MESES[+p.ini.slice(5) - 1] + ' a ' + mesCurto(p.fim) + ' (acumulado)'
