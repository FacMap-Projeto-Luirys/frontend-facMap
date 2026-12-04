# FacMap

Orientação de carreira em TI para estudantes de Ciência da Computação da FACAPE.
Versão web (desktop + responsiva) do protótipo `interface-inova-o`.

**Stack:** React 19 · TypeScript · CSS Modules · Vite. API em `backend-facMap` (FastAPI).

## Rodando

```bash
npm install
npm run dev      # desenvolvimento
npm run build    # checagem de tipos + build de produção
```

## Rotas (hash router)

| Rota                   | Tela                                  | Acesso            |
| ---------------------- | ------------------------------------- | ----------------- |
| `#/`                   | Landing page                          | público           |
| `#/login`              | Login                                 | só deslogado      |
| `#/cadastro`           | Criação de conta                      | só deslogado      |
| `#/avaliacao/perfil`   | Etapa 1 — questionário                | logado            |
| `#/avaliacao/areas`    | Etapa 2 — áreas e cenário prático     | perfil respondido |
| `#/avaliacao/resultado`| Etapa 3 — resultado e prévia do PDI   | área escolhida    |
| `#/painel`             | Etapa 4 — painel do PDI/oportunidades | avaliação concluída |
| `#/configuracoes`      | Configurações da conta (nome e senha) | logado            |

## Estrutura

```
src/
  components/   Button, Badge, Icon, Logo, Modal, ProgressBar, TextField, Toast, UserChip
  context/      AuthContext (login/cadastro via API), AssessmentContext (respostas, resultado e progresso
                da trilha), SavedJobsContext (vagas salvas na conta)
  data/         content.ts — todos os textos, áreas e oportunidades
  pages/        Landing, Auth (Login/Signup), Assessment (3 etapas), Dashboard
  utils/        api.ts — cliente HTTP com o token JWT; text.ts — comparação de palavras-chave
  styles/       global.css — tokens de cor, reset e utilitários
  router.tsx    roteador mínimo baseado em hash
```

## Observações

- **Backend**: login, cadastro e avaliação usam a API do `backend-facMap` (JWT).
  Configure a URL em `.env` (`VITE_API_URL`, veja `.env.example`). O padrão é `http://localhost:8000`.
  O token fica no `localStorage`; se a API responder 401, a sessão é encerrada.
- **Estágios do mercado**: a página pública **Vagas** (`app.html#/vagas`, no menu da landing) e a aba
  Vagas do painel listam estágios em tecnologia de outros sites, que o backend busca na API da Adzuna
  (`GET /jobs/internships`, rota pública, veja o README do backend). Visitantes veem as vagas e um
  convite para a avaliação; com a avaliação feita, aparece o filtro "Só as que combinam com meu perfil".
  Dá para filtrar por texto, área, local (Petrolina e Juazeiro, remotas ou estado), data de publicação
  e só as que combinam com o perfil. Cada vaga mostra o começo da descrição; "Ver detalhes" abre o
  resumo que a Adzuna envia, as habilidades que a vaga pede e o link para se candidatar.
  Sem a chave da Adzuna no backend, o painel mostra só as oportunidades da FACAPE e um aviso.
- **Progresso da trilha**: o que o aluno marca em "Minha semana" e nas etapas do PDI fica na conta
  (`GET`/`PUT /progress`) e aparece igual em qualquer aparelho. O navegador guarda uma cópia: se a API
  não responder, o progresso segue nele e sobe na próxima visita (marcações feitas antes desta versão
  também sobem, na primeira vez que o aluno entra). "Refazer avaliação" apaga o progresso aqui e na conta.
- **Vagas salvas**: o marcador nos cards e nos detalhes (oportunidades da FACAPE e vagas do mercado)
  guarda a vaga na conta (`/saved-jobs`); a lista fica no topo da aba Vagas do painel, com até 100 vagas.
  Só aparece para quem está logado, também na página pública Vagas.
- **Analisar com meu perfil**: nos detalhes de uma vaga do mercado (e na lista de salvas), leva o título
  e a descrição para a aba Analisar, que já mostra o resultado. Aparece para quem concluiu a avaliação.
- **Resultado da avaliação**: calculado pelo backend a partir de `app/data/assessment.json`
  (afinidades, "por que", disciplina e prévia do PDI).
- Cores dinâmicas por área usam a variável CSS `--accent` (definida via `style`)
  combinada com `color-mix()` nos módulos CSS.
