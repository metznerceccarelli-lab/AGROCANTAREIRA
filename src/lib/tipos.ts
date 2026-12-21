import type { Detalhe } from './leitorRelatorio'
import type { Periodo } from './formato'

export const TIPOS_CUSTO = ['Mão de obra', 'Maquinários', 'Insumos', 'Outros custos'] as const
export const COR_TIPO: Record<string, string> = {
  'Mão de obra': '#38bdf8', 'Maquinários': '#a78bfa', Insumos: '#22c55e', 'Outros custos': '#f59e0b',
}

/** Um lançamento de custo: Etapa × Fazenda × Operação × Tipo. */
export type Linha = {
  id: string
  etapa: string
  cultura: string
  fazenda: string
  area: number
  operacao: string
  tipo: string
  valor: number
  /** valor original do relatório, quando alguém ajustou à mão */
  valorOriginal?: number
  obs?: string
  manual?: boolean
  detalhes?: Detalhe[]
}

export type Dimensao = 'cultura' | 'etapa' | 'fazenda' | 'operacao' | 'tipo'
export type Agregado = Record<Dimensao, Record<string, number>>

/** Um relatório anexado (um período), com os totais já somados para o painel. */
export type Relatorio = {
  id: string
  periodo: Periodo
  empresa: string
  safra: string
  area: number | null
  totalOriginal: number
  total: number
  agregado: Agregado
  ajustes: number
  qtdLinhas: number
  nomeArquivo: string
  enviadoEm: string
}
