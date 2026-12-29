-- pedido para entrega: mesmo cardápio e mesmo painel
begin;
-- a loja liga ou desliga a entrega e escolhe a taxa no painel (taxa vazia = a combinar)
create table public.sorv_loja (id int primary key default 1 check (id = 1), entrega boolean not null default true, taxa numeric(7,2) check (taxa between 0 and 999));
insert into public.sorv_loja (id) values (1);
alter table public.sorv_loja enable row level security;
grant select on public.sorv_loja to anon, authenticated; grant update on public.sorv_loja to authenticated;
create policy sorv_loja_ver on public.sorv_loja for select to anon, authenticated using (true);
create policy sorv_loja_upd on public.sorv_loja for update to authenticated using ((select public.sorv_eh_admin())) with check ((select public.sorv_eh_admin()));
alter table public.sorv_pedidos alter column mesa drop not null, add column entrega jsonb;
alter table public.sorv_pedidos add constraint sorv_pedidos_destino check ((mesa is null) <> (entrega is null));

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
commit;
