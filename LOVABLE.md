# Abrir no Lovable e ligar o login

1. No Lovable, importe este repositório do GitHub (`metznerceccarelli-lab/AGROCANTAREIRA`).
2. Ative o **Lovable Cloud** no projeto.
3. Cole no chat do Lovable o pedido abaixo.

---

Ative o Lovable Cloud com login por e-mail e senha. Todas as páginas só abrem para quem estiver logado.
Mostre no topo o nome do setor, o e-mail e o papel do usuário (administrador ou usuário) e um botão "Sair", como no portal da loja.

Troque o armazenamento do arquivo `src/lib/armazenamento.ts` (hoje IndexedDB) por tabelas do Cloud, mantendo as mesmas 4 funções e os mesmos tipos de `src/lib/tipos.ts`:
- tabela `relatorios`: uma linha por relatório (id texto, periodo, empresa, safra, area, total_original, total, agregado jsonb, ajustes, qtd_linhas, nome_arquivo, enviado_em).
- tabela `linhas_custo`: uma linha por lançamento (relatorio_id, e os campos do tipo `Linha`; detalhes em jsonb).
- guarde o PDF original no Storage, num bucket privado `relatorios`, e mostre um botão "Abrir PDF original".
Só usuários logados leem e gravam. Só administradores excluem relatórios.

Adicione o botão "Quem acessa o quê" para o administrador liberar cada sistema por usuário, como no portal da loja.
