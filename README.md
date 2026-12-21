# Sistemas Agrocantareira

Portal com vários sistemas da Agropecuária Morro da Cantareira num mesmo acesso, interligados.

| Sistema | Rota | O que faz |
|---|---|---|
| Início | `/portal` | Tela "Escolha um sistema" com os cards. |
| Custo de produção | `/custo` | Lê o PDF do **Relatório Análise de Custo Agrícola**, confere com o Total Geral e mostra o custo por cultura, etapa, fazenda, operação e tipo de custo. Os valores podem ser ajustados à mão e há lançamentos manuais. |
| Painel geral | `/painel` | Junta os valores de todos os sistemas: custo de cada mês, acumulado do ano, por cultura, tipo, etapa e fazenda. |

## Como o custo do mês é calculado

O relatório do sistema sai **acumulado** (ex.: jan a nov). O custo só de novembro é a diferença entre o acumulado até novembro e o acumulado até outubro. Por isso, anexe o relatório de cada mês.

## Onde os dados ficam

Por enquanto, no navegador de quem usa (IndexedDB). Para ter login e os mesmos dados em qualquer computador, siga o `LOVABLE.md`. Toda a gravação passa por `src/lib/armazenamento.ts`.

## Novo sistema

1. Crie a página em `src/pages`.
2. Acrescente a rota em `src/App.tsx`.
3. Acrescente o card em `src/lib/sistemas.ts` (com `somaNoPainel: true` se entra no Painel geral).

## Rodar no computador

```sh
npm install
npm run dev
```

Feito com React, Vite, TypeScript e Tailwind.
