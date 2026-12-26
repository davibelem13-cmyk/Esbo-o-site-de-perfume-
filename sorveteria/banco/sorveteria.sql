-- Sorveteria: cardápio, mesas com QR, pedidos e caixa (prefixo sorv_)
create table public.sorv_admins (user_id uuid primary key references auth.users(id) on delete cascade, criado_em timestamptz not null default now());
create or replace function public.sorv_eh_admin() returns boolean language sql stable security definer set search_path to '' as
$$ select exists (select 1 from public.sorv_admins where user_id = (select auth.uid())); $$;

create table public.sorv_produtos (
  id uuid primary key default gen_random_uuid(), nome text not null check (char_length(nome) between 1 and 80), descricao text check (char_length(descricao) <= 300),
  categoria text not null check (char_length(categoria) between 1 and 40), linha text check (char_length(linha) <= 40), preco numeric(8,2) not null check (preco >= 0), foto_url text,
  sabores_max int not null default 0 check (sabores_max between 0 and 6), disponivel boolean not null default true, ordem int not null default 0, criado_em timestamptz not null default now());
create unique index sorv_produtos_nome_unico on public.sorv_produtos (categoria, lower(btrim(nome)));
create table public.sorv_sabores (
  id text primary key check (id ~ '^[a-z0-9-]{1,40}$'), nome text not null, cor text not null default '#ffffff' check (cor ~ '^#[0-9a-fA-F]{6}$'), disponivel boolean not null default true, ordem int not null default 0);
-- adicionais pagos: "vale" são as categorias em que cada um aparece
create table public.sorv_adicionais (
  id uuid primary key default gen_random_uuid(), nome text not null check (char_length(nome) between 1 and 40), preco numeric(8,2) not null check (preco >= 0),
  vale text[] not null default '{}', disponivel boolean not null default true, ordem int not null default 0);
create unique index sorv_adicionais_nome_unico on public.sorv_adicionais (lower(btrim(nome)));
create table public.sorv_mesas (
  numero int primary key check (numero between 1 and 500), codigo text not null unique check (codigo ~ '^[a-z0-9]{6,12}$'), ativa boolean not null default true);
create table public.sorv_pedidos (
  id uuid primary key default gen_random_uuid(), token uuid not null default gen_random_uuid(), criado_em timestamptz not null default now(),
  numero int not null, mesa int not null, cliente text not null, obs text, itens jsonb not null, total numeric(9,2) not null, pagamento text,
  status text not null default 'novo' check (status in ('novo','preparando','pronto','entregue','cancelado')), mudou_em timestamptz not null default now(), impresso boolean not null default false);
create index sorv_pedidos_criado on public.sorv_pedidos (criado_em desc);
create table public.sorv_caixas (
  id uuid primary key default gen_random_uuid(), aberto_em timestamptz not null default now(), fechado_em timestamptz, fundo numeric(9,2) not null default 0 check (fundo >= 0),
  contado numeric(9,2), esperado numeric(9,2), obs text check (char_length(obs) <= 300));
create unique index sorv_caixas_um_aberto on public.sorv_caixas ((true)) where fechado_em is null;
create table public.sorv_caixa_mov (
  id uuid primary key default gen_random_uuid(), caixa_id uuid not null references public.sorv_caixas(id), criado_em timestamptz not null default now(),
  tipo text not null check (tipo in ('entrada','saida')), forma text not null check (forma in ('Pix','Dinheiro','Cartão','Outro')), descricao text not null check (char_length(descricao) <= 120),
  valor numeric(9,2) not null check (valor > 0), pedido_id uuid unique references public.sorv_pedidos(id), categoria text check (char_length(categoria) <= 40));
create index sorv_caixa_mov_caixa on public.sorv_caixa_mov (caixa_id);
create index sorv_caixa_mov_criado on public.sorv_caixa_mov (criado_em);

alter table public.sorv_admins enable row level security;   alter table public.sorv_produtos enable row level security;
alter table public.sorv_sabores enable row level security;  alter table public.sorv_mesas enable row level security;
alter table public.sorv_adicionais enable row level security;
alter table public.sorv_pedidos enable row level security;  alter table public.sorv_caixas enable row level security;
alter table public.sorv_caixa_mov enable row level security;
create policy sorv_admins_si on public.sorv_admins for select to authenticated using (user_id = (select auth.uid()));
create policy sorv_produtos_ver on public.sorv_produtos for select to anon, authenticated using (disponivel or (select public.sorv_eh_admin()));
create policy sorv_produtos_ins on public.sorv_produtos for insert to authenticated with check ((select public.sorv_eh_admin()));
create policy sorv_produtos_upd on public.sorv_produtos for update to authenticated using ((select public.sorv_eh_admin())) with check ((select public.sorv_eh_admin()));
create policy sorv_produtos_del on public.sorv_produtos for delete to authenticated using ((select public.sorv_eh_admin()));
create policy sorv_sabores_ver on public.sorv_sabores for select to anon, authenticated using (disponivel or (select public.sorv_eh_admin()));
create policy sorv_sabores_upd on public.sorv_sabores for update to authenticated using ((select public.sorv_eh_admin())) with check ((select public.sorv_eh_admin()));
grant select on public.sorv_adicionais to anon, authenticated; grant insert, update, delete on public.sorv_adicionais to authenticated;
create policy sorv_adicionais_ver on public.sorv_adicionais for select to anon, authenticated using (disponivel or (select public.sorv_eh_admin()));
create policy sorv_adicionais_ins on public.sorv_adicionais for insert to authenticated with check ((select public.sorv_eh_admin()));
create policy sorv_adicionais_upd on public.sorv_adicionais for update to authenticated using ((select public.sorv_eh_admin())) with check ((select public.sorv_eh_admin()));
create policy sorv_adicionais_del on public.sorv_adicionais for delete to authenticated using ((select public.sorv_eh_admin()));
create policy sorv_mesas_adm on public.sorv_mesas for all to authenticated using ((select public.sorv_eh_admin())) with check ((select public.sorv_eh_admin()));
create policy sorv_pedidos_ver on public.sorv_pedidos for select to authenticated using ((select public.sorv_eh_admin()));
create policy sorv_pedidos_upd on public.sorv_pedidos for update to authenticated using ((select public.sorv_eh_admin())) with check ((select public.sorv_eh_admin()));
create policy sorv_caixas_adm on public.sorv_caixas for all to authenticated using ((select public.sorv_eh_admin())) with check ((select public.sorv_eh_admin()));
create policy sorv_mov_adm on public.sorv_caixa_mov for all to authenticated using ((select public.sorv_eh_admin())) with check ((select public.sorv_eh_admin()));

-- o QR de cada mesa leva um código; aqui ele vira o número da mesa
create or replace function public.sorv_mesa(cod text) returns int language sql stable security definer set search_path to '' as
$$ select numero from public.sorv_mesas where codigo = lower(btrim(cod)) and ativa; $$;

-- pedido da mesa: o preço vem sempre do banco, nunca do celular do cliente
create or replace function public.sorv_pedir(p jsonb) returns jsonb language plpgsql security definer set search_path to '' as $$
declare m int; it jsonb; pr public.sorv_produtos; q int; sab text[]; nomes text[]; lista jsonb := '[]'; tot numeric := 0; n int; nome_ text; ret record; extra numeric; adic jsonb; nx int;
begin
  select numero into m from public.sorv_mesas where codigo = lower(btrim(p->>'mesa')) and ativa;
  if m is null then raise exception 'mesa'; end if;
  nome_ := left(btrim(coalesce(p->>'cliente','')), 40);
  if nome_ = '' then raise exception 'nome'; end if;
  if jsonb_typeof(p->'itens') is distinct from 'array' or jsonb_array_length(p->'itens') not between 1 and 30 then raise exception 'itens'; end if;
  perform pg_advisory_xact_lock(hashtext('sorv_pedir'));
  if (select count(*) from public.sorv_pedidos where mesa = m and criado_em > now() - interval '5 minutes') >= 15
     or (select count(*) from public.sorv_pedidos where criado_em > now() - interval '1 minute') >= 60 then raise exception 'muitos'; end if;
  for it in select * from jsonb_array_elements(p->'itens') loop
    select * into pr from public.sorv_produtos where id = (it->>'id')::uuid and disponivel;
    if pr.id is null then raise exception 'indisponivel'; end if;
    q := (it->>'q')::int; if q is null or q not between 1 and 20 then raise exception 'itens'; end if;
    nomes := null;
    if pr.sabores_max > 0 then
      if jsonb_typeof(it->'sabores') is distinct from 'array' then raise exception 'sabores'; end if;
      select array_agg(x) into sab from jsonb_array_elements_text(it->'sabores') x;
      if coalesce(array_length(sab,1),0) not between 1 and pr.sabores_max then raise exception 'sabores'; end if;
      select array_agg(s.nome order by u.o) into nomes from unnest(sab) with ordinality u(i,o) join public.sorv_sabores s on s.id = u.i and s.disponivel;
      if coalesce(array_length(nomes,1),0) <> array_length(sab,1) then raise exception 'indisponivel'; end if;
    end if;
    extra := 0; adic := '[]';
    if jsonb_typeof(it->'extras') = 'array' and jsonb_array_length(it->'extras') > 0 then
      select coalesce(sum(a.preco), 0), jsonb_agg(jsonb_build_object('nome', a.nome, 'preco', a.preco) order by a.ordem, a.nome), count(*) into extra, adic, nx
        from public.sorv_adicionais a where a.disponivel and pr.categoria = any(a.vale) and a.id::text in (select jsonb_array_elements_text(it->'extras'));
      if nx <> jsonb_array_length(it->'extras') then raise exception 'indisponivel'; end if;
    end if;
    -- preco = uma unidade já com os adicionais
    lista := lista || jsonb_build_object('q', q, 'nome', pr.nome, 'categoria', pr.categoria, 'preco', pr.preco + extra, 'sabores', coalesce(to_jsonb(nomes), '[]'::jsonb), 'adicionais', adic);
    tot := tot + q * (pr.preco + extra);
  end loop;
  select coalesce(max(numero),0) + 1 into n from public.sorv_pedidos
    where criado_em >= (date_trunc('day', now() at time zone 'America/Recife') at time zone 'America/Recife');
  insert into public.sorv_pedidos (numero, mesa, cliente, obs, itens, total)
    values (n, m, nome_, left(nullif(btrim(coalesce(p->>'obs','')),''),200), lista, tot) returning id, token into ret;
  return jsonb_build_object('id', ret.id, 'token', ret.token, 'numero', n, 'mesa', m, 'total', tot);
end $$;

-- o cliente acompanha só o pedido dele (precisa do token)
create or replace function public.sorv_acompanhar(pid uuid, ptoken uuid) returns jsonb language sql stable security definer set search_path to '' as
$$ select jsonb_build_object('status', status, 'numero', numero, 'mesa', mesa, 'total', total) from public.sorv_pedidos where id = pid and token = ptoken; $$;

create or replace function public.sorv_caixa_agrupado(de timestamptz, ate timestamptz, grupo text)
returns table(bucket text, tipo text, forma text, categoria text, site boolean, qtd int, valor numeric) language sql stable set search_path to '' as $$
  select to_char(m.criado_em at time zone 'America/Recife', case grupo when 'dia' then 'HH24' when 'mes' then 'YYYY-MM-DD' else 'YYYY-MM' end),
         m.tipo, m.forma, coalesce(m.categoria, case when m.tipo = 'entrada' then 'Venda' else 'Outro' end), m.pedido_id is not null, count(*)::int, sum(m.valor)
  from public.sorv_caixa_mov m where m.criado_em >= de and m.criado_em < ate and public.sorv_eh_admin() group by 1,2,3,4,5 $$;

revoke all on function public.sorv_caixa_agrupado(timestamptz,timestamptz,text) from public, anon;
revoke all on function public.sorv_mesa(text), public.sorv_pedir(jsonb), public.sorv_acompanhar(uuid,uuid), public.sorv_eh_admin() from public;
grant execute on function public.sorv_caixa_agrupado(timestamptz,timestamptz,text) to authenticated;
grant execute on function public.sorv_mesa(text), public.sorv_pedir(jsonb), public.sorv_acompanhar(uuid,uuid), public.sorv_eh_admin() to anon, authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('sorv-fotos','sorv-fotos',true,3145728,array['image/webp','image/jpeg','image/png']);
create policy sorv_fotos_adm_ins on storage.objects for insert to authenticated with check (bucket_id = 'sorv-fotos' and (select public.sorv_eh_admin()));
create policy sorv_fotos_adm_sel on storage.objects for select to authenticated using (bucket_id = 'sorv-fotos' and (select public.sorv_eh_admin()));
create policy sorv_fotos_adm_del on storage.objects for delete to authenticated using (bucket_id = 'sorv-fotos' and (select public.sorv_eh_admin()));

-- o mesmo usuário provisório das outras lojas
insert into public.sorv_admins (user_id) select id from auth.users where email = 'admin@painel.local';
insert into public.sorv_mesas (numero, codigo) select n, substr(md5(gen_random_uuid()::text),1,8) from generate_series(1,12) n;

-- dados de exemplo
insert into public.sorv_sabores (id,nome,cor,ordem) values
('ceu-azul','Céu azul','#45b1f0',1),('morango','Morango','#e8415a',2),('creme','Creme','#fff0cf',3),('chocolate','Chocolate','#6b3420',4),('flocos','Flocos','#fff8ea',5),
('coco','Coco','#fffdf8',6),('acai','Açaí','#4d1a4f',7),('maracuja','Maracujá','#ffbf2e',8),('limao','Limão','#cfe57a',9),('doce-de-leite','Doce de leite','#d08a3f',10),
('romeu-e-julieta','Romeu e Julieta','#fff3df',11),('avela','Avelã','#c39a70',12);
insert into public.sorv_adicionais (nome,preco,vale,ordem) values
('Calda de chocolate',3,'{Sorvete na bola,Milkshakes,Sorvete de pote}',1),
('Calda de morango',3,'{Sorvete na bola,Milkshakes,Sorvete de pote}',2),
('Leite condensado',3,'{Sorvete na bola,Milkshakes,Sorvete de pote}',3),
('Leite em pó',3,'{Sorvete na bola,Milkshakes,Sorvete de pote}',4),
('Granulado',2,'{Sorvete na bola,Milkshakes,Sorvete de pote}',5),
('Castanha',4,'{Sorvete na bola,Milkshakes,Sorvete de pote}',6),
('Canudinho de biscoito',3,'{Sorvete na bola,Milkshakes}',7),
('Chantilly',4,'{Sorvete na bola,Milkshakes}',8);
insert into public.sorv_produtos (categoria,linha,nome,descricao,preco,foto_url,sabores_max,ordem) values
('Sorvete na bola',null,'1 bola','Um sabor no copinho. Pra matar a vontade.',7,'/assets/fotos-6/bolas-1.webp',1,1),
('Sorvete na bola',null,'2 bolas','Dois sabores, sem ter que escolher um só.',12,'/assets/fotos-6/bolas-2.webp',2,2),
('Sorvete na bola',null,'3 bolas','Três sabores empilhados até o alto.',16,'/assets/fotos-6/bolas-3.webp',3,3),
('Picolés','De fruta','Morango','Com pedacinhos da fruta.',5,'/assets/fotos-6/picole-morango.webp',0,10),
('Picolés','De fruta','Limão','Azedinho que arrepia.',5,'/assets/fotos-6/picole-limao.webp',0,11),
('Picolés','De fruta','Uva','Roxo de deixar a língua contando.',5,'/assets/fotos-6/picole-uva.webp',0,12),
('Picolés','De fruta','Abacaxi','Gelado, doce e com um toque ácido.',5,'/assets/fotos-6/picole-abacaxi.webp',0,13),
('Picolés','De fruta','Maracujá','Com sementinha e tudo.',5,'/assets/fotos-6/picole-maracuja.webp',0,14),
('Picolés','De fruta','Manga','Manga madura no palito, sem sujar a mão.',5,'/assets/fotos-6/picole-manga.webp',0,15),
('Picolés','De fruta','Foguete','Três cores e três sabores num palito só.',6,'/assets/fotos-6/picole-foguete.webp',0,16),
('Picolés','Cremosos','Coco','Cremoso, com coco ralado.',6,'/assets/fotos-6/picole-coco.webp',0,20),
('Picolés','Cremosos','Chocolate','Chocolate do começo ao fim.',6,'/assets/fotos-6/picole-chocolate.webp',0,21),
('Picolés','Cremosos','Milho verde','Gosto de São João em qualquer mês.',6,'/assets/fotos-6/picole-milho.webp',0,22),
('Picolés','Premium','Creme com castanhas','Casca de chocolate que estala, cheia de castanha.',10,'/assets/fotos-6/picole-castanhas.webp',0,30),
('Picolés','Premium','Brigadeiro','Chocolate com casca de chocolate e granulado.',10,'/assets/fotos-6/picole-brigadeiro.webp',0,31),
('Picolés','Premium','Leite em pó','Creme de leite em pó no banho de chocolate branco.',10,'/assets/fotos-6/picole-ninho.webp',0,32),
('Picolés','Premium','Morango com chocolate','Morango cremoso mergulhado no chocolate.',10,'/assets/fotos-6/picole-morangochoc.webp',0,33),
('Picolés','Premium','Açaí com granola','Açaí, casca branca e granola crocante.',10,'/assets/fotos-6/picole-acai.webp',0,34),
('Picolés','Premium','Pistache','Coberto e recheado de pistache.',12,'/assets/fotos-6/picole-pistache.webp',0,35),
('Milkshakes','Gourmet','Morango','Sorvete de morango batido, chantilly e calda.',18,'/assets/fotos-6/shake-morango.webp',0,40),
('Milkshakes','Gourmet','Chocolate','Grosso, gelado e com calda até o fim do copo.',18,'/assets/fotos-6/shake-chocolate.webp',0,41),
('Milkshakes','Gourmet','Maracujá','Doce e azedinho no mesmo gole.',18,'/assets/fotos-6/shake-maracuja.webp',0,42),
('Milkshakes','Gourmet','Céu azul','O azul que toda criança aponta.',18,'/assets/fotos-6/shake-ceu-azul.webp',0,43),
('Milkshakes','Premium','Avelã com leite em pó','Creme de avelã, leite em pó e muito chantilly.',24,'/assets/fotos-6/shake-avela.webp',0,50),
('Milkshakes','Premium','Pistache','Pistache batido, com calda de pistache.',26,'/assets/fotos-6/shake-pistache.webp',0,51),
('Milkshakes','Premium','Malte crocante','Malte com flocos que estalam no canudo.',24,'/assets/fotos-6/shake-malte.webp',0,52),
('Milkshakes','Premium','Biscoito com creme','Biscoito de chocolate triturado no sorvete de creme.',24,'/assets/fotos-6/shake-biscoito.webp',0,53),
('Sorvete de pote',null,'Pote pequeno','500 ml, até 2 sabores. Pra dividir, ou não.',18,'/assets/fotos-6/pote-p.webp',2,60),
('Sorvete de pote',null,'Pote médio','1 litro, até 3 sabores. A sobremesa da casa toda.',30,'/assets/fotos-6/pote-m.webp',3,61),
('Sorvete de pote',null,'Pote grande','2 litros, até 4 sabores. Domingo resolvido.',52,'/assets/fotos-6/pote-g.webp',4,62);
