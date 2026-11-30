-- Caju & Cia: execute no Supabase em SQL Editor > New query > Run
create table if not exists public.clientes (
  id uuid primary key references auth.users(id) on delete cascade,
  nome text not null, telefone text not null, cpf text not null, cep text not null,
  endereco text not null, numero text not null, bairro text not null, cidade text not null, uf char(2) not null
);

create table if not exists public.produtos (
  id int primary key, nome text not null, categoria text not null,
  preco numeric(10,2) not null check (preco > 0),
  unidade text not null, emoji text not null, descricao text not null,
  ativo boolean not null default true
);

create table if not exists public.pedidos (
  id bigint generated always as identity primary key,
  cliente_id uuid not null references public.clientes(id) on delete cascade,
  itens jsonb not null, total numeric(10,2) not null,
  pagamento text not null, parcelas int not null default 1,
  status text not null, entrega text not null,
  criado_em timestamptz not null default now()
);

alter table public.clientes enable row level security;
alter table public.produtos enable row level security;
alter table public.pedidos  enable row level security;

drop policy if exists clientes_proprio on public.clientes;
create policy clientes_proprio on public.clientes for all to authenticated
  using (id = auth.uid()) with check (id = auth.uid());
drop policy if exists produtos_leitura on public.produtos;
create policy produtos_leitura on public.produtos for select to anon, authenticated using (ativo);
-- pedidos: o cliente só LÊ os próprios. Não há permissão de inserir/alterar direto.
drop policy if exists pedidos_leitura on public.pedidos;
create policy pedidos_leitura on public.pedidos for select to authenticated using (cliente_id = auth.uid());

grant select, insert, update on public.clientes to authenticated;
grant select on public.produtos to anon, authenticated;
grant select on public.pedidos to authenticated;

create or replace function public.criar_pedido(p_itens jsonb, p_pagamento text, p_parcelas int)
returns public.pedidos language plpgsql security definer set search_path = '' as $$
declare
  c public.clientes; v_itens jsonb; v_total numeric(10,2); novo public.pedidos;
begin
  select * into c from public.clientes where id = auth.uid();
  if not found then raise exception 'Complete o cadastro de cliente antes de comprar.'; end if;
  if p_pagamento is null or p_pagamento not in ('pix','credito','debito','boleto','dinheiro') then
    raise exception 'Forma de pagamento inválida.'; end if;
  if p_parcelas is null or p_parcelas not between 1 and 3 or (p_pagamento <> 'credito' and p_parcelas <> 1) then
    raise exception 'Parcelamento inválido.'; end if;
  if p_itens is null or jsonb_typeof(p_itens) <> 'array' or jsonb_array_length(p_itens) not between 1 and 50 then
    raise exception 'Carrinho vazio ou inválido.'; end if;
  if exists (select 1 from jsonb_to_recordset(p_itens) as i(id int, qty int)
             left join public.produtos p on p.id = i.id and p.ativo
             where p.id is null or i.qty is null or i.qty not between 1 and 99) then
    raise exception 'Há um item inválido no carrinho.'; end if;
  if (select count(*) <> count(distinct i.id) from jsonb_to_recordset(p_itens) as i(id int, qty int)) then
    raise exception 'Há itens repetidos no carrinho.'; end if;

  select jsonb_agg(jsonb_build_object('id', p.id, 'nome', p.nome, 'preco', p.preco, 'qty', i.qty) order by p.id),
         sum(p.preco * i.qty)
    into v_itens, v_total
    from jsonb_to_recordset(p_itens) as i(id int, qty int) join public.produtos p on p.id = i.id;

  insert into public.pedidos (cliente_id, itens, total, pagamento, parcelas, status, entrega)
  values (c.id, v_itens, v_total, p_pagamento, p_parcelas,
    case when p_pagamento in ('credito','debito') then 'Pago (simulado)'
         when p_pagamento = 'dinheiro' then 'Pagar na entrega'
         else 'Aguardando pagamento' end,
    format('%s, %s - %s, %s/%s - CEP %s', c.endereco, c.numero, c.bairro, c.cidade, c.uf, c.cep))
  returning * into novo;
  return novo;
end $$;
revoke all on function public.criar_pedido(jsonb, text, int) from public, anon;
grant execute on function public.criar_pedido(jsonb, text, int) to authenticated;

insert into public.produtos (id, nome, categoria, preco, unidade, emoji, descricao) values
 (1,'Castanha de caju torrada','Salgados',24.90,'200 g','🥜','Torrada na hora, crocante e levemente salgada.'),
 (2,'Cajuína gelada','Bebidas',12.00,'500 ml','🧃','Bebida clara e doce, clássico cearense.'),
 (3,'Rapadura tradicional','Doces',6.50,'100 g','🟫','Rapadura de engenho, doce e firme.'),
 (4,'Doce de caju em calda','Doces',18.00,'400 g','🍯','Caju inteiro cozido em calda.'),
 (5,'Paçoca artesanal','Doces',9.90,'150 g','🍬','Amendoim moído com açúcar, macia.'),
 (6,'Tapioca granulada','Salgados',8.50,'500 g','🥣','Goma pronta para a sua tapioca.'),
 (7,'Suco de caju integral','Bebidas',14.00,'1 L','🍹','Suco puro, sem adição de açúcar.'),
 (8,'Queijo coalho','Salgados',29.90,'300 g','🧀','Ideal para assar na brasa.'),
 (9,'Cocada de forno','Doces',7.50,'80 g','🥥','Cocada dourada e cremosa.'),
 (10,'Kit Café da Manhã Nordestino','Kits',39.90,'4 itens','🧺','Tapioca, queijo coalho, cajuína e rapadura.')
on conflict (id) do nothing;
