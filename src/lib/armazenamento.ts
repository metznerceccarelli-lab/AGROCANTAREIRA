/**
 * Onde os dados ficam guardados.
 *
 * Hoje: no próprio navegador (IndexedDB), para o portal funcionar sem configuração.
 * Para ter login e os mesmos dados em qualquer computador, troque estas funções
 * pelas tabelas do Lovable Cloud / Supabase (veja LOVABLE.md). O resto do portal
 * só usa as funções abaixo, então nada mais precisa mudar.
 */
import { createStore, del, get, set } from 'idb-keyval'
import type { Linha, Relatorio } from './tipos'

const banco = createStore('agrocantareira', 'dados')

export async function listarRelatorios(): Promise<Relatorio[]> {
  return (await get<Relatorio[]>('relatorios', banco)) ?? []
}

export async function lerLinhas(id: string): Promise<Linha[]> {
  return (await get<Linha[]>('linhas:' + id, banco)) ?? []
}

export async function salvarRelatorio(rel: Relatorio, linhas?: Linha[]) {
  if (linhas) await set('linhas:' + rel.id, linhas, banco)
  const todos = (await listarRelatorios()).filter((r) => r.id !== rel.id)
  await set('relatorios', [...todos, rel], banco)
}

export async function excluirRelatorio(id: string) {
  await del('linhas:' + id, banco)
  await set('relatorios', (await listarRelatorios()).filter((r) => r.id !== id), banco)
}
