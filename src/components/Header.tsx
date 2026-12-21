import { Link, NavLink } from 'react-router-dom'
import { BarChart3, CircleDollarSign, Home } from 'lucide-react'

const itens = [
  { to: '/portal', nome: 'Início', icone: Home },
  { to: '/custo', nome: 'Custo', icone: CircleDollarSign },
  { to: '/painel', nome: 'Painel', icone: BarChart3 },
]

export default function Header() {
  return (
    <header className="bg-topo border-b border-linha sticky top-0 z-10">
      <div className="max-w-[1240px] mx-auto px-5 py-3 flex items-center gap-4 flex-wrap">
        <Link to="/portal" className="flex flex-col">
          <b className="text-[19px] font-bold leading-tight">Sistemas Agrocantareira</b>
          <small className="text-apagado text-[13px]">Agropecuária Morro da Cantareira</small>
        </Link>
        <nav className="ml-auto flex gap-2 flex-wrap">
          {itens.map(({ to, nome, icone: I }) => (
            <NavLink key={to} to={to} className={({ isActive }) => 'botao ' + (isActive ? 'bg-cartao2' : '')}>
              <I size={18} /> {nome}
            </NavLink>
          ))}
        </nav>
      </div>
    </header>
  )
}
