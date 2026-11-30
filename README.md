# Caju & Cia (AV2 UNINASSAU)

Sistema de loja no estilo SaaS. `frontend/` (um único index.html), `backend/api/` (funções Vercel) e `supabase/schema.sql`.
Pagamentos são **simulados**.

## API
| Rota | Login? | O que faz |
|---|---|---|
| POST /api/register `{name,email,password}` | não | cria a conta |
| POST /api/login `{email,password}` | não | devolve `access_token` |
| GET /api/profile | sim | usuário + cadastro de cliente |
| PUT /api/profile `{nome,cpf,telefone,cep,endereco,numero,bairro,cidade,uf}` | sim | salva o cadastro |
| GET /api/products | não | lista os produtos |
| POST /api/orders `{items:[{id,qty}],payment,installments}` | sim | cria o pedido |
| GET /api/orders | sim | lista seus pedidos |

`payment`: pix, credito, debito, boleto ou dinheiro. `installments`: 1 a 3 (mais de 1 só no crédito).
Rotas com login usam o cabeçalho `Authorization: Bearer SEU_TOKEN`.

## Como colocar no ar
1. **Supabase:** SQL Editor > New query > cole `supabase/schema.sql` > Run.
   Para testes, você pode desativar *Confirm email* (Authentication > Sign In / Providers > Email).
2. **Segredos:** copie o seu `.env` antigo para `backend/.env` (ele não vem neste zip). Nunca use a chave service_role.
3. **Local:** `cd backend && npm install && npx vercel dev`. Abra `frontend/index.html` com o Live Server.
   `FRONTEND_URL` precisa ser igual à origem do Live Server (ex.: http://127.0.0.1:5500).
4. **Vercel (backend):** Root Directory `backend`; variáveis SUPABASE_URL, SUPABASE_ANON_KEY, FRONTEND_URL. Faça o deploy.
5. **Frontend:** em `index.html`, troque `https://SUA-API.vercel.app` pela URL do backend. Publique com Root Directory `frontend`.

## Segurança
- Preço e total são calculados no banco.
- O cliente só vê os próprios dados (RLS) e não consegue inserir nem alterar pedidos direto na tabela.
- Use CPF e dados fictícios nos testes. O CPF é validado só pelo tamanho.
- O monitor da API oculta token, senha e CPF nas respostas exibidas.
