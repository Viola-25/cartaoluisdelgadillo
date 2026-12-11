# Cartão de visita digital — Dr. Luis Fernando Delgadillo Trigo

Site estático (HTML + CSS + JS, sem build), hospedado no **GitHub Pages**, com banco de dados, autenticação e armazenamento de arquivos no **Supabase**.

```text
index.html                                      → o cartão público (consulta o Supabase via JS)
supabase-config.js                              → URL pública e chave pública (publishable/anon) do Supabase
admin/index.html                                → tela de login e estrutura do painel do professor
admin/admin.css                                 → estilos do painel
admin/admin.js                                  → lógica de edição, uploads e salvamento no Supabase
supabase/migrations/001_criar_tabelas_curriculo.sql → schema, índices, RLS e buckets (fotos e arquivos)
supabase/seed.sql                               → carga inicial gerada a partir de content/*.json
content/*.json                                  → cópia de segurança dos dados originais
COMO-EDITAR.md                                  → guia simples em português para o professor
```

## Como funciona

1. O `index.html` carrega `supabase-config.js`, consulta em paralelo as 9 tabelas do Supabase (`identidade`, `resumo_paragrafos`, `contatos`, `formacao`, `experiencias`, `links`, `fotos`, `arquivos`, `secoes`) filtrando os itens visíveis e ordenados por `ordem`, e monta a página em português ou espanhol (quando o espanhol estiver vazio, exibe o português).
2. O professor acessa `/admin/`, entra com e-mail e senha via **Supabase Auth**, edita qualquer seção, envia fotos ou arquivos (PDF, documentos) e clica em **Salvar**.
3. As alterações vão direto para o Postgres e Storage do Supabase e aparecem imediatamente no site publicado no GitHub Pages, **sem precisar de conta no GitHub e sem redeploy**.

---

## Segurança e controle de acesso

- **RLS ativado em todas as tabelas:**
  - `SELECT` liberado para `anon` e `authenticated` (leitura pública do cartão).
  - `INSERT`, `UPDATE` e `DELETE` liberados apenas para `authenticated`.
- **Storage (`fotos` e `arquivos`):**
  - Buckets públicos para leitura; upload, atualização e remoção liberados apenas para `authenticated`.
- **Chaves:** `supabase-config.js` contém apenas a URL do projeto e a chave pública (`publishable` / `anon`). **Nunca** coloque `service_role` ou secret keys no código ou no repositório.
- **Cadastro público desativado:** não há botão de criar conta em `/admin/` e o projeto no Supabase deve ficar com *Allow new users to sign up* desativado.

---

## Setup do projeto Supabase (referência)

Caso precise recriar o ambiente em outro projeto Supabase:

1. **Crie o projeto** no painel do Supabase (ex.: região `sa-east-1`).
2. **Rode a migration** [`supabase/migrations/001_criar_tabelas_curriculo.sql`](supabase/migrations/001_criar_tabelas_curriculo.sql) no **SQL Editor** do Supabase.
   Isso cria as 9 tabelas, índices, policies de RLS e os buckets públicos `fotos` e `arquivos`.
3. **Rode o seed** [`supabase/seed.sql`](supabase/seed.sql) no **SQL Editor** para migrar os dados iniciais de `content/*.json`.
4. **Configure a autenticação (usuário único do professor):**
   - Em **Authentication → Sign In / Providers → Email**, desative **Allow new users to sign up** (para ninguém criar conta sozinho).
   - Em **Authentication → URL Configuration**, adicione a URL do site no GitHub Pages em **Site URL** e em **Redirect URLs** (incluindo `https://SEU-USUARIO.github.io/cartaoluisdelgadillo/admin/`).
   - Em **Authentication → Users → Add user → Create new user**, crie o usuário `delgadillo@uol.com.br` com **Auto Confirm User** marcado (ou envie o convite para ele definir a senha).
5. **Configure [`supabase-config.js`](supabase-config.js):**
   - Preencha `url` (Project URL) e `anonKey` (Publishable key ou anon key pública) obtidos em **Project Settings → API**.

---

## Desenvolvimento local

Como a página usa scripts e requisições HTTP, sirva os arquivos por um servidor local:

```powershell
python -m http.server 8000
# ou
npx serve .
```

Depois abra:
- Cartão público: `http://localhost:8000/`
- Painel administrativo: `http://localhost:8000/admin/`

## Notas técnicas

- Sem dependência de build: HTML + CSS + JavaScript puro com `@supabase/supabase-js@2.49.4` e `qrcode-generator@1.4.4` via CDN.
- Ícones: Font Awesome 6 via CDN.
- Recursos do cartão virtual: geração client-side de vCard (`.vcf`), QR Code em SVG com download, compartilhamento nativo/cópia de link, galeria de fotos com lightbox e download direto de arquivos.
