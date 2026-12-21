import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import Header from './components/Header'
import Portal from './pages/Portal'
import CustoProducao from './pages/CustoProducao'
import PainelGeral from './pages/PainelGeral'
import { DadosProvider } from './lib/dados'

export default function App() {
  return (
    <BrowserRouter>
      <DadosProvider>
        <Header />
        <main className="max-w-[1240px] mx-auto px-5 pt-7 pb-16">
          <Routes>
            <Route path="/" element={<Navigate to="/portal" replace />} />
            <Route path="/portal" element={<Portal />} />
            <Route path="/custo" element={<CustoProducao />} />
            <Route path="/painel" element={<PainelGeral />} />
            <Route path="*" element={<Navigate to="/portal" replace />} />
          </Routes>
        </main>
      </DadosProvider>
    </BrowserRouter>
  )
}
