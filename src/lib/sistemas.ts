import { BarChart3, CircleDollarSign, type LucideIcon } from 'lucide-react'

/**
 * Sistemas do portal. Para incluir um novo sistema:
 * 1. crie a página em src/pages,
 * 2. acrescente a rota em src/App.tsx,
 * 3. acrescente o sistema aqui (com somaNoPainel: true se o valor dele entra no Painel geral).
 */
export type Sistema = {
  id: string
  rota: string
  nome: string
  descricao: string
  icone: LucideIcon
  cor: string
  somaNoPainel?: boolean
}

export const SISTEMAS: Sistema[] = [
  {
    id: 'custo',
    rota: '/custo',
    nome: 'Custo de produção',
    descricao:
      'Relatório Análise de Custo Agrícola mês a mês: por cultura, etapa, fazenda, operação e tipo de custo, com valores editáveis.',
    icone: CircleDollarSign,
    cor: 'text-green-400',
    somaNoPainel: true,
  },
  {
    id: 'painel',
    rota: '/painel',
    nome: 'Painel geral',
    descricao:
      'Gráficos e resumos que juntam os valores de todos os sistemas: custo de cada mês, acumulado do ano e onde o dinheiro vai.',
    icone: BarChart3,
    cor: 'text-sky-400',
  },
]
