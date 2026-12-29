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
  numero int not null, mesa int, entrega jsonb, cliente text not null, obs text, itens jsonb not null, total numeric(9,2) not null, pagamento text,
  status text not null default 'novo' check (status in ('novo','preparando','pronto','entregue','cancelado')), mudou_em timestamptz not null default now(), impresso boolean not null default false,
  constraint sorv_pedidos_destino check ((mesa is null) <> (entrega is null)));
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

-- a loja liga ou desliga a entrega e escolhe a taxa no painel (taxa vazia = a combinar)
create table public.sorv_loja (id int primary key default 1 check (id = 1), entrega boolean not null default true, taxa numeric(7,2) check (taxa between 0 and 999));
insert into public.sorv_loja (id) values (1);
alter table public.sorv_loja enable row level security;
grant select on public.sorv_loja to anon, authenticated; grant update on public.sorv_loja to authenticated;
create policy sorv_loja_ver on public.sorv_loja for select to anon, authenticated using (true);
create policy sorv_loja_upd on public.sorv_loja for update to authenticated using ((select public.sorv_eh_admin())) with check ((select public.sorv_eh_admin()));

-- o QR de cada mesa leva um código; aqui ele vira o número da mesa
create or replace function public.sorv_mesa(cod text) returns int language sql stable security definer set search_path to '' as
$$ select numero from public.sorv_mesas where codigo = lower(btrim(cod)) and ativa; $$;

-- pedido da mesa ou para entrega: preço e taxa vêm sempre do banco, nunca do celular do cliente
create or replace function public.sorv_pedir(p jsonb) returns jsonb language plpgsql security definer set search_path to '' as $$
declare m int; it jsonb; pr public.sorv_produtos; q int; sab text[]; nomes text[]; lista jsonb := '[]'; tot numeric := 0; n int; nome_ text; ret record; extra numeric; adic jsonb; nx int; loja public.sorv_loja; e jsonb; ent jsonb; tel text; troco numeric;
begin
  if jsonb_typeof(p->'entrega') = 'object' then
    select * into loja from public.sorv_loja where id = 1;
    if not coalesce(loja.entrega, false) then raise exception 'sem-entrega'; end if;
    e := p->'entrega'; tel := regexp_replace(coalesce(e->>'telefone',''), '\D', '', 'g');
    if length(tel) in (12,13) and left(tel,2) = '55' then tel := substr(tel,3); end if;
    if length(tel) not in (10,11) then raise exception 'telefone'; end if;
    if btrim(coalesce(e->>'rua','')) = '' or btrim(coalesce(e->>'bairro','')) = '' then raise exception 'endereco'; end if;
    if coalesce(e->>'forma','') not in ('Pix','Dinheiro','Cartão') then raise exception 'forma'; end if;
    if e->>'forma' = 'Dinheiro' and coalesce(e->>'troco','') ~ '^[0-9]{1,4}([.][0-9]{1,2})?$' then troco := (e->>'troco')::numeric; end if;
    ent := jsonb_build_object('telefone', tel, 'rua', left(btrim(e->>'rua'),120), 'bairro', left(btrim(e->>'bairro'),60),
      'referencia', left(btrim(coalesce(e->>'referencia','')),120), 'forma', e->>'forma', 'troco', nullif(troco,0), 'taxa', loja.taxa);
  else
    select numero into m from public.sorv_mesas where codigo = lower(btrim(p->>'mesa')) and ativa;
    if m is null then raise exception 'mesa'; end if;
  end if;
  nome_ := left(btrim(coalesce(p->>'cliente','')), 40);
  if nome_ = '' then raise exception 'nome'; end if;
  if jsonb_typeof(p->'itens') is distinct from 'array' or jsonb_array_length(p->'itens') not between 1 and 30 then raise exception 'itens'; end if;
  perform pg_advisory_xact_lock(hashtext('sorv_pedir'));
  if ent is not null and ((select count(*) from public.sorv_pedidos where entrega->>'telefone' = tel and criado_em > now() - interval '30 minutes') >= 4
     or (select count(*) from public.sorv_pedidos where entrega is not null and criado_em > now() - interval '10 minutes') >= 40) then raise exception 'muitos'; end if;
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
  -- o troco só vale se cobrir a conta
  if ent is not null then tot := tot + coalesce(loja.taxa, 0); if troco is not null and troco > 0 and troco < tot then raise exception 'troco'; end if; end if;
  select coalesce(max(numero),0) + 1 into n from public.sorv_pedidos
    where criado_em >= (date_trunc('day', now() at time zone 'America/Recife') at time zone 'America/Recife');
  insert into public.sorv_pedidos (numero, mesa, cliente, obs, itens, total, entrega)
    values (n, m, nome_, left(nullif(btrim(coalesce(p->>'obs','')),''),200), lista, tot, ent) returning id, token into ret;
  return jsonb_build_object('id', ret.id, 'token', ret.token, 'numero', n, 'mesa', m, 'total', tot, 'entrega', ent is not null);
end $$;

-- o cliente acompanha só o pedido dele (precisa do token)
create or replace function public.sorv_acompanhar(pid uuid, ptoken uuid) returns jsonb language sql stable security definer set search_path to '' as
$$ select jsonb_build_object('status', status, 'numero', numero, 'mesa', mesa, 'total', total, 'entrega', entrega is not null) from public.sorv_pedidos where id = pid and token = ptoken; $$;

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
('Calda de chocolate',3,'{Sorvete na bola,Milkshakes}',1),
('Calda de morango',3,'{Sorvete na bola,Milkshakes}',2),
('Leite condensado',3,'{Sorvete na bola,Milkshakes}',3),
('Leite em pó',3,'{Sorvete na bola,Milkshakes}',4),
('Granulado',2,'{Sorvete na bola,Milkshakes}',5),
('Castanha',4,'{Sorvete na bola,Milkshakes}',6),
('Canudinho de biscoito',3,'{Sorvete na bola,Milkshakes}',7),
('Chantilly',4,'{Sorvete na bola,Milkshakes}',8);
-- picolés e potes: cardápio online da unidade Araripe; milkshakes: cardápio de Ouricuri (levantados em 29/12/2026, falta a loja confirmar)
insert into public.sorv_produtos (categoria,linha,nome,descricao,preco,foto_url,sabores_max,ordem) values
('Sorvete na bola',null,'1 bola','Um sabor no copinho. Pra matar a vontade.',7,'/assets/fotos-6/bolas-1.webp',1,1),
('Sorvete na bola',null,'2 bolas','Dois sabores, sem ter que escolher um só.',12,'/assets/fotos-6/bolas-2.webp',2,2),
('Sorvete na bola',null,'3 bolas','Três sabores empilhados até o alto.',16,'/assets/fotos-6/bolas-3.webp',3,3),
('Picolés','Tradicional','Morango','Docinho, gelado e com gosto de fruta.',2,'/assets/reais-1/picole-morango.webp',0,101),
('Picolés','Tradicional','Limão','Azedinho que arrepia.',2,'/assets/reais-1/picole-limao.webp',0,102),
('Picolés','Tradicional','Açaí','O roxo que todo mundo conhece, agora no palito.',2,'/assets/reais-1/picole-acai.webp',0,103),
('Picolés','Tradicional','Coco','Cremoso, com gosto de praia.',2,'/assets/reais-1/picole-coco.webp',0,104),
('Picolés','Tradicional','Graviola','Fruta do quintal em versão gelada.',2,'/assets/reais-1/picole-graviola.webp',0,105),
('Picolés','Tradicional','Milho Verde','Gosto de São João em qualquer mês.',2,'/assets/reais-1/picole-milho-verde.webp',0,106),
('Picolés','Tradicional','Chocolate','O clássico que nunca erra.',2,'/assets/reais-1/picole-chocolate.webp',0,107),
('Picolés','Tradicional','Brigadeiro','Festa de aniversário sem precisar de convite.',2,'/assets/reais-1/picole-brigadeiro.webp',0,108),
('Picolés','Tradicional','Napolitano','Chocolate, morango e creme. Não precisa escolher.',2,'/assets/reais-1/picole-napolitano.webp',0,109),
('Picolés','Tradicional','Leite Condensado','Docinho do começo ao palito.',2,'/assets/reais-1/picole-leite-condensado.webp',0,110),
('Picolés','Tradicional','Amendoim','Sabor torradinho que puxa outro.',2,'/assets/reais-1/picole-amendoim.webp',0,111),
('Picolés','Tradicional','Biscoito','Lembra o lanche da tarde, só que gelado.',2,'/assets/reais-1/picole-biscoito.webp',0,112),
('Picolés','Tradicional','Chiclete','Colorido, doce e o preferido da criançada.',2,'/assets/reais-1/picole-chiclete.webp',0,113),
('Picolés','Tradicional','Flocos','Creme com pedacinhos de chocolate.',2,'/assets/reais-1/picole-flocos.webp',0,114),
('Picolés','Skimo','Skimo Chocolate','Chocolate por dentro e por fora. 55 g.',3,'/assets/reais-1/picole-skimo-chocolate.webp',0,115),
('Picolés','Skimo','Skimo Morango','Morango com casca de chocolate. 55 g.',3,'/assets/reais-1/picole-skimo-morango.webp',0,116),
('Picolés','Skimo','Skimo Coco','Coco com casca de chocolate. 55 g.',3,'/assets/reais-1/picole-skimo-coco.webp',0,117),
('Picolés','Skimo','Skimo Leite Condensado','Leite condensado com casca de chocolate. 55 g.',3,'/assets/reais-1/picole-skimo-leite-condensado.webp',0,118),
('Picolés','Skimo','Skimo Chocolate Branco','Chocolate branco com casca de chocolate. 55 g.',3,'/assets/reais-1/picole-skimo-chocolate-branco.webp',0,119),
('Picolés','Especiale','Especiale Prestígio','Coco coberto de chocolate.',6,'/assets/reais-1/picole-especiale-prestigio.webp',0,120),
('Picolés','Especiale','Especiale Q Maltine','Malte com casca de chocolate.',6,'/assets/reais-1/picole-especiale-q-maltine.webp',0,121),
('Picolés','Especiale','Especiale Doce de Leite','Doce de leite com casca de chocolate.',6,'/assets/reais-1/picole-especiale-doce-de-leite.webp',0,122),
('Picolés','Especiale','Especiale Bombom Branco','Bombom branco com cobertura de chocolate branco.',6,'/assets/reais-1/picole-especiale-bombom-branco.webp',0,123),
('Picolés','QMaxx','QMaxx Pistache','Cobertura com pedaços de pistache.',8.99,'/assets/reais-1/picole-qmaxx-pistache.webp',0,124),
('Picolés','QMaxx','QMaxx Cookies','Baunilha, chocolate branco e biscoito de chocolate.',8.99,'/assets/reais-1/picole-qmaxx-cookies.webp',0,125),
('Picolés','QMaxx','QMaxx Brigadeirão','Chocolate meio amargo e granulado por fora, brigadeiro por dentro.',8.99,'/assets/reais-1/picole-qmaxx-brigadeirao.webp',0,126),
('Picolés','QMaxx','QMaxx Q Sonho','Gosto de bombom, com chocolate e amendoim por fora.',8.99,'/assets/reais-1/picole-qmaxx-q-sonho.webp',0,127),
('Picolés','QMaxx','QMaxx Petit Gâteau','A sobremesa famosa, agora no palito.',8.99,'/assets/reais-1/picole-qmaxx-petit-gateau.webp',0,128),
('Picolés','QMaxx','QMaxx Mousse de Maracujá','Mousse com cobertura e sementes de maracujá.',8.99,'/assets/reais-1/picole-qmaxx-mousse-de-maracuja.webp',0,129),
('Picolés','QMaxx','QMaxx Chocoleite ZERO','A versão zero do Chocoleite.',8.99,'/assets/reais-1/picole-qmaxx-chocoleite-zero.webp',0,130),
('Sorvete de pote','2 litros','4 em 1','Chocolate, morango, creme e flocos no mesmo pote. 1 kg, 2 litros.',29.99,'/assets/reais-1/pote-4-em-1.webp',0,131),
('Sorvete de pote','2 litros','Napolitano','Chocolate, baunilha e morango, um do lado do outro. 1 kg, 2 litros.',29.99,'/assets/reais-1/pote-napolitano.webp',0,132),
('Sorvete de pote','2 litros','Flocos','Nata com flocos de chocolate meio amargo. 1 kg, 2 litros.',29.99,'/assets/reais-1/pote-flocos.webp',0,133),
('Sorvete de pote','2 litros','Chocolate','Pra quem não divide. 1 kg, 2 litros.',29.99,'/assets/reais-1/pote-chocolate.webp',0,134),
('Sorvete de pote','2 litros','Trio Chocolate, Flocos e Creme','Três favoritos num pote só. 1 kg, 2 litros.',29.99,'/assets/reais-1/pote-trio-chocolate-flocos-e-creme.webp',0,135),
('Sorvete de pote','2 litros','Creme com Passas','Creme suave com uvas-passas. 1 kg, 2 litros.',29.99,'/assets/reais-1/pote-creme-com-passas.webp',0,136),
('Sorvete de pote','2 litros','Nata com Goiaba','Nata com recheio de goiabada. 1 kg, 2 litros.',29.99,'/assets/reais-1/pote-nata-com-goiaba.webp',0,137),
('Sorvete de pote','2 litros','Sonho de Valsa','Bombom, amendoim, flocos de chocolate e wafer. 1 kg, 2 litros.',29.99,'/assets/reais-1/pote-sonho-de-valsa.webp',0,138),
('Sorvete de pote','2 litros','Pavê','Chocolate, leite condensado e biscoito. 1 kg, 2 litros.',29.99,'/assets/reais-1/pote-pave.webp',0,139),
('Sorvete de pote','2 litros','Sensação','Morango com iogurte e flocos de chocolate. 1 kg, 2 litros.',29.99,'/assets/reais-1/pote-sensacao.webp',0,140),
('Sorvete de pote','2 litros','Delícia de Abacaxi','Abacaxi cremoso e refrescante. 1 kg, 2 litros.',29.99,'/assets/reais-1/pote-delicia-de-abacaxi.webp',0,141),
('Sorvete de pote','2 litros','Unicórnio','Colorido, doce e divertido. 2 litros.',29.99,'/assets/reais-1/pote-unicornio.webp',0,142),
('Sorvete de pote','Especial','Torta Gelada Qmaltine','Creme, chocolate e pedaços crocantes de malte. 750 g, 1,5 litro.',31.99,'/assets/reais-1/pote-torta-gelada-qmaltine.webp',0,143),
('Sorvete de pote','Especial','Leitinho Trufado','Leitinho cremoso com trufa.',31.99,'/assets/reais-1/pote-leitinho-trufado.webp',0,144),
('Sorvete de pote','Especial','Mousse de Maracujá','Doce e azedinho na mesma colher.',31.99,'/assets/reais-1/pote-mousse-de-maracuja.webp',0,145),
('Sorvete de pote','Especial','Iogurte Grego','Cremoso e levemente ácido. 750 g, 1,5 litro.',31.99,'/assets/reais-1/pote-iogurte-grego.webp',0,146),
('Sorvete de pote','Especial','Leitinho com Açaí','Dois queridinhos no mesmo pote.',31.99,'/assets/reais-1/pote-leitinho-com-acai.webp',0,147),
('Sorvete de pote','Especial','QGresco','Creme com biscoito de chocolate crocante.',31.99,'/assets/reais-1/pote-qgresco.webp',0,148),
('Sorvete de pote','Premium','Bombom Ferrero','Chocolate com avelã, bem cremoso. 700 g, 1 litro.',31.99,'/assets/reais-1/pote-bombom-ferrero.webp',0,149),
('Sorvete de pote','Premium','Chocolate Belga','Chocolate intenso e ultra cremoso. 700 g, 1 litro.',31.99,'/assets/reais-1/pote-chocolate-belga.webp',0,150),
('Sorvete de pote','Premium','Duplo Malte','Chocolate maltado em dobro. 700 g, 1 litro.',31.99,'/assets/reais-1/pote-duplo-malte.webp',0,151),
('Sorvete de pote','Premium','Cheesecake de Uva','Creme de cheesecake com cobertura de uva. 700 g, 1 litro.',29,'/assets/reais-1/pote-cheesecake-de-uva.webp',0,152),
('Sorvete de pote','Premium','Açaí Zero','Açaí sem adição de açúcar. 900 g, 1 litro.',45,'/assets/reais-1/pote-acai-zero.webp',0,153),
('Sorvete de pote','Mini','Mini pote Brigadeiro','Brigadeiro com granulado. 500 g, 1 litro.',21.99,'/assets/reais-1/pote-mini-pote-brigadeiro.webp',0,154),
('Sorvete de pote','Mini','Mini pote Flocos','Nata com flocos de chocolate meio amargo. 500 g, 1 litro.',21.99,'/assets/reais-1/pote-mini-pote-flocos.webp',0,155),
('Sorvete de pote','Mini','Mini pote Napolitano','Chocolate, baunilha e morango. 500 g, 1 litro.',21.99,'/assets/reais-1/pote-mini-pote-napolitano.webp',0,156),
('Sorvete de pote','Mini','Mini pote Brownie','Chocolate intenso com jeito de brownie.',21.99,null,0,157),
('Sorvete de pote','Copão','Copão Flocos','Nata com flocos de chocolate.',9.99,'/assets/reais-1/pote-copao-flocos.webp',0,158),
('Sorvete de pote','Copão','Copão Napolitano','Chocolate, baunilha e morango.',9.99,'/assets/reais-1/pote-copao-napolitano.webp',0,159),
('Sorvete de pote','Copão','Copão Trio','Três sabores num copo só. 300 ml.',9.99,'/assets/reais-1/pote-copao-trio.webp',0,160),
('Sorvete de pote','Copão','Copão Iogurte Grego com Amarena','Iogurte grego com calda de amarena. 400 ml.',9.99,'/assets/reais-1/pote-copao-iogurte-grego-com-amarena.webp',0,161),
('Sorvete de pote','Copão','Copão Maracujá','Azedinho na medida. 400 ml.',9.99,'/assets/reais-1/pote-copao-maracuja.webp',0,162),
('Sorvete de pote','Copão','Copão Lattissimo Trufado','Leite cremoso com trufa. 400 ml.',9.99,'/assets/reais-1/pote-copao-lattissimo-trufado.webp',0,163),
('Sorvete de pote','Potinho','Potinho Morango','A dose certa de morango.',3,'/assets/reais-1/pote-potinho-morango.webp',0,164),
('Sorvete de pote','Potinho','Potinho Flocos','A dose certa de flocos.',3,'/assets/reais-1/pote-potinho-flocos.webp',0,165),
('Sorvete de pote','Potinho','Potinho Passas','A dose certa de creme com passas.',3,'/assets/reais-1/pote-potinho-passas.webp',0,166),
('Milkshakes',null,'Choconinho','Creme ninho batido, cobertura de chocolate, chantilly e raspas de chocolate.',16,'/assets/fotos-6/shake-avela.webp',0,167),
('Milkshakes',null,'Ovomaltine','Sorvete de Ovomaltine batido, cobertura de chocolate e chantilly.',15,'/assets/fotos-6/shake-malte.webp',0,168),
('Milkshakes',null,'Sonho de Valsa','Sorvete de Sonho de Valsa batido, cobertura de chocolate, chantilly e o bombom.',15,'/assets/reais-1/shake-sonho.webp',0,169),
('Milkshakes',null,'Crocante','Sorvete crocante batido, cobertura de caramelo, chantilly e amendoim.',15,'/assets/reais-1/shake-crocante.webp',0,170),
('Milkshakes',null,'Unicórnio','Sorvete Blue Ace batido, cobertura de morango, chantilly, confeitos e marshmallow.',15,'/assets/reais-1/shake-unicornio.webp',0,171),
('Milkshakes',null,'Frozen','Sorvete Blue Ace batido, cobertura de kiwi, chantilly e cristais de açúcar azul.',15,'/assets/reais-1/shake-frozen.webp',0,172),
('Milkshakes',null,'Milkshake do seu jeito','Você escolhe até 3 sabores de sorvete e a gente bate.',13,'/assets/fotos-6/shake-morango.webp',3,173);
