import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import * as arm from './armazenamento'
import { agregar, ordenar } from './calculos'
import type { Linha, Relatorio } from './tipos'

type Ctx = {
  relatorios: Relatorio[]
  carregando: boolean
  linhasDe: (id: string) => Promise<Linha[]>
  salvarNovo: (r: Omit<Relatorio, 'total' | 'agregado' | 'ajustes' | 'qtdLinhas'>, linhas: Linha[]) => Promise<void>
  salvarLinhas: (id: string, linhas: Linha[]) => Promise<void>
  excluir: (id: string) => Promise<void>
}
const Dados = createContext<Ctx | null>(null)

export function DadosProvider({ children }: { children: ReactNode }) {
  const [relatorios, setRelatorios] = useState<Relatorio[]>([])
  const [carregando, setCarregando] = useState(true)
  const recarregar = useCallback(async () => setRelatorios(ordenar(await arm.listarRelatorios())), [])
  useEffect(() => { recarregar().finally(() => setCarregando(false)) }, [recarregar])

  const linhasDe = useCallback((id: string) => arm.lerLinhas(id), [])
  const salvarNovo: Ctx['salvarNovo'] = async (r, linhas) => {
    const g = agregar(linhas)
    await arm.salvarRelatorio({ ...r, total: g.total, agregado: g.agregado, ajustes: g.ajustes, qtdLinhas: linhas.length }, linhas)
    await recarregar()
  }
  const salvarLinhas: Ctx['salvarLinhas'] = async (id, linhas) => {
    const r = relatorios.find((x) => x.id === id)
    if (!r) return
    const g = agregar(linhas)
    await arm.salvarRelatorio({ ...r, total: g.total, agregado: g.agregado, ajustes: g.ajustes, qtdLinhas: linhas.length }, linhas)
    await recarregar()
  }
  const excluir = async (id: string) => { await arm.excluirRelatorio(id); await recarregar() }

  return <Dados.Provider value={{ relatorios, carregando, linhasDe, salvarNovo, salvarLinhas, excluir }}>{children}</Dados.Provider>
}

export function useDados() {
  const c = useContext(Dados)
  if (!c) throw new Error('useDados fora do DadosProvider')
  return c
}
