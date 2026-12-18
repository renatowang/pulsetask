# PulseTask Nuvem — Calendário, Fila de Tarefas e Controle de Acesso

Aplicativo web multipágina de listas de tarefas e prazos com **Supabase Auth**, **Postgres Row-Level Security (RLS)**, modo **offline-first** com sincronização automática e interface em **Português (Brasil)**.

## Publicação no GitHub Pages
Este repositório já está configurado para hospedagem estática em subcaminho (ex.: `https://renatowang.github.io/pulsetask/`):
1. Acesse **Settings → Pages** no repositório do GitHub.
2. Em **Build and deployment → Source**, selecione **Deploy from a branch**.
3. Escolha a branch **`main`** e a pasta **`/ (root)`**, depois clique em **Save**.
4. Em poucos segundos, o app ficará online em `https://renatowang.github.io/pulsetask/`.

*(Opcional: caso use cadastro de novos usuários com confirmação por e-mail, adicione `https://renatowang.github.io/pulsetask/` em **Authentication → URL Configuration** no painel do Supabase.)*

## Arquitetura
- **Projeto Supabase**: `pulsetask` (`mvkrkfcqfxbmqcdjwbbt`, região `sa-east-1`)
- **Tabelas Postgres** (`public`):
  - `access_profiles` — Perfis de acesso reutilizáveis (escopo de visibilidade + 9 permissões)
  - `app_users` — Hierarquia de usuários vinculada 1:1 ao `auth.users`
  - `task_lists` — Listas de tarefas / projetos ilimitados
  - `access_profile_list_rights` — Matriz de permissões por lista (`none`, `read`, `write`) aplicada via RLS
  - `tasks` — Tarefas vinculadas a uma lista e responsável, com urgência `1–5` e prazos
  - `user_preferences` — Preferências por usuário
- **Edge Function**: `manage-users` (gestão autenticada de usuários sem expor a `service_role` key).
- **Frontend**: HTML/CSS/JS puro com chave pública `publishable` (`supabase-client.js`), cache offline + fila de sincronização (`app.js`) e Service Worker compatível com subcaminho (`sw.js`).

## Contas Demo (Senha: `123456`)
- `alex@pulsetask.app` — **Administrador** (Todos os usuários, Leitura e Escrita em todas as listas)
- `maya@pulsetask.app` — **Gestor de Equipe** (Próprias e subordinados; Somente Leitura em *Executivo e Planejamento*)
- `liam@pulsetask.app` — **Colaborador** (Somente próprias; *Executivo e Planejamento* oculta, *Operações com Clientes* Somente Leitura, sem exclusão)
- `clara@pulsetask.app` — **Visualizador (Somente Leitura)** (Todos os usuários em modo somente leitura)

## Executar Localmente
```powershell
powershell -ExecutionPolicy Bypass -File .\serve.ps1
```
Acesse `http://localhost:8765/`.
