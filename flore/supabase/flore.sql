-- Florê (salão feminino): agenda própria (tabelas flo_*) no projeto Supabase "sites-lojas".
-- Parte da agenda da Barber Shop Belém (bsb_*), com três diferenças:
--   1. cada profissional só recebe os serviços que faz (flo_prof_servicos);
--   2. cada serviço tem a sua duração, e um atendimento longo ocupa todas as horas dele;
--   3. o expediente fica numa tabela (flo_expediente), um registro por dia da semana.
create extension if not exists pgcrypto;
create extension if not exists btree_gist with schema extensions;

create table public.flo_profissionais (nome text primary key, especialidade text not null default '', ordem integer not null default 0, ativo boolean not null default true);
create table public.flo_servicos (nome text primary key, duracao_min integer not null default 60 check (duracao_min between 60 and 600 and duracao_min % 60 = 0), ordem integer not null default 0, ativo boolean not null default true);
create table public.flo_prof_servicos (
  profissional text not null references public.flo_profissionais(nome) on update cascade on delete cascade,
  servico text not null references public.flo_servicos(nome) on update cascade on delete cascade,
  primary key (profissional, servico)
);
-- dia da semana ISO: 1 = segunda ... 7 = domingo; sem registro = fechado
create table public.flo_expediente (dia_semana integer primary key check (dia_semana between 1 and 7), abre time not null, fecha time not null, check (fecha > abre));
create table public.flo_admins (user_id uuid primary key references auth.users(id) on delete cascade, nome text not null default '');
create table public.flo_config (chave text primary key, valor jsonb not null);
create table public.flo_bloqueados (telefone text primary key check (telefone ~ '^\d{10,11}$'), motivo text, criado_em timestamptz not null default now());
create table public.flo_agendamentos (
  id uuid primary key default gen_random_uuid(),
  codigo text not null unique default upper(substr(encode(gen_random_bytes(6), 'hex'), 1, 6)),
  dia date not null, hora time not null,
  profissional text not null references public.flo_profissionais(nome) on update cascade,
  servico text not null,
  duracao_min integer not null default 60 check (duracao_min between 60 and 600),
  nome text not null check (length(nome) between 1 and 70),
  telefone text not null check (telefone ~ '^\d{10,11}$' or telefone = ''),
  status text not null default 'marcado' check (status in ('marcado','cancelado','bloqueio','atendido','faltou')),
  origem text not null default 'site' check (origem in ('site','painel')),
  criado_em timestamptz not null default now(), alterado_em timestamptz,
  cancelado_por text check (cancelado_por in ('cliente','salao')),
  valor numeric(8,2) check (valor is null or (valor >= 0 and valor <= 100000)),
  pagamento text check (pagamento is null or pagamento in ('pix','debito','credito','dinheiro','cheque')),
  desconto numeric(6,2) not null default 0 check (desconto >= 0 and desconto <= 10)
);
-- a mesma profissional nunca tem dois atendimentos que se cruzam
alter table public.flo_agendamentos add constraint flo_agend_sem_choque exclude using gist (
  profissional with =, tsrange(dia + hora, dia + hora + make_interval(mins => duracao_min)) with &&) where (status <> 'cancelado');
create unique index flo_agend_tel on public.flo_agendamentos (dia, hora, telefone) where status = 'marcado' and telefone <> '';
create index flo_agend_dia on public.flo_agendamentos (dia);
create index flo_agendamentos_caixa on public.flo_agendamentos (dia) where status = 'atendido';
create table public.flo_folgas (
  id uuid primary key default gen_random_uuid(), dia date not null,
  profissional text references public.flo_profissionais(nome) on update cascade on delete cascade,
  motivo text not null default '' check (length(motivo) <= 80),
  criado_em timestamptz not null default now(), hora_ini time, hora_fim time,
  constraint flo_folgas_horas_ok check ((hora_ini is null and hora_fim is null) or (hora_ini is not null and hora_fim is not null and hora_fim > hora_ini))
);
create index flo_folgas_dia on public.flo_folgas (dia);
create unique index flo_folgas_unica on public.flo_folgas (dia, coalesce(profissional, ''), coalesce(hora_ini, '00:00'), coalesce(hora_fim, '24:00'));

alter table public.flo_profissionais enable row level security;
alter table public.flo_servicos enable row level security;
alter table public.flo_prof_servicos enable row level security;
alter table public.flo_expediente enable row level security;
alter table public.flo_admins enable row level security;
alter table public.flo_config enable row level security;
alter table public.flo_bloqueados enable row level security;
alter table public.flo_agendamentos enable row level security;
alter table public.flo_folgas enable row level security;
revoke all on public.flo_profissionais, public.flo_servicos, public.flo_prof_servicos, public.flo_expediente, public.flo_admins, public.flo_config, public.flo_bloqueados, public.flo_agendamentos, public.flo_folgas from anon, authenticated;

create or replace function public.flo_e_admin() returns boolean language sql stable security definer set search_path to 'public' as $$
  select exists (select 1 from public.flo_admins where user_id = (select auth.uid()));
$$;

create or replace function public.flo_grade(p_dia date, p_min integer default 60) returns setof time language sql stable set search_path to 'public' as $$
  select h::time
  from public.flo_expediente e,
       generate_series(p_dia + e.abre, p_dia + e.fecha - make_interval(mins => p_min), interval '1 hour') as h
  where e.dia_semana = extract(isodow from p_dia)
    and p_dia <= (now() at time zone 'America/Recife')::date + 30
    and h >= (now() at time zone 'America/Recife') + interval '1 hour';
$$;

create or replace function public.flo_folga_em(p_dia date, p_hora time, p_prof text, p_min integer default 60) returns boolean language sql stable security definer set search_path to 'public' as $$
  select exists (select 1 from public.flo_folgas f
                 where f.dia = p_dia and (f.profissional is null or f.profissional = p_prof)
                   and (f.hora_ini is null or (p_dia + p_hora < p_dia + f.hora_fim and p_dia + p_hora + make_interval(mins => p_min) > p_dia + f.hora_ini)));
$$;

-- quem faz o serviço (serviço vazio = todas)
create or replace function public.flo_quem_faz(p_servico text, p_profissional text) returns setof text language sql stable security definer set search_path to 'public' as $$
  select p.nome from public.flo_profissionais p
  where p.ativo
    and (coalesce(p_profissional, 'auto') = 'auto' or p.nome = p_profissional)
    and (p_servico is null or exists (select 1 from public.flo_prof_servicos ps where ps.profissional = p.nome and ps.servico = p_servico));
$$;

create or replace function public.flo_folgas_site(p_servico text default null, p_profissional text default 'auto') returns table(dia date) language sql stable security definer set search_path to 'public' as $$
  select d::date
  from generate_series((now() at time zone 'America/Recife')::date, (now() at time zone 'America/Recife')::date + 31, interval '1 day') d
  where not exists (
    select 1 from public.flo_quem_faz(p_servico, p_profissional) q
    where not exists (select 1 from public.flo_folgas f
                      where f.dia = d::date and (f.profissional is null or f.profissional = q) and f.hora_ini is null))
  order by 1;
$$;

create or replace function public.flo_horarios(p_dia date, p_servico text, p_profissional text default 'auto') returns table(hora text) language sql stable security definer set search_path to 'public' as $$
  select to_char(g, 'HH24:MI')
  from public.flo_servicos s, public.flo_grade(p_dia, s.duracao_min) g
  where s.nome = p_servico and s.ativo
    and exists (
      select 1 from public.flo_quem_faz(p_servico, p_profissional) q
      where not public.flo_folga_em(p_dia, g, q, s.duracao_min)
        and not exists (select 1 from public.flo_agendamentos a
                        where a.dia = p_dia and a.profissional = q and a.status <> 'cancelado'
                          and a.dia + a.hora < p_dia + g + make_interval(mins => s.duracao_min)
                          and a.dia + a.hora + make_interval(mins => a.duracao_min) > p_dia + g))
  order by 1;
$$;

create or replace function public.flo_agendar(p_dia date, p_hora text, p_profissional text, p_servico text, p_nome text, p_telefone text) returns json language plpgsql security definer set search_path to 'public' as $$
declare
  v_hora time;
  v_tel text := regexp_replace(coalesce(p_telefone, ''), '\D', '', 'g');
  v_nome text := btrim(regexp_replace(coalesce(p_nome, ''), '\s+', ' ', 'g'));
  v_prof text;
  v_cod text;
  v_min integer;
  v_agora timestamp := now() at time zone 'America/Recife';
begin
  if p_hora !~ '^([01]\d|2[0-3]):[0-5]\d$' then return json_build_object('erro', 'hora'); end if;
  v_hora := p_hora::time;
  select duracao_min into v_min from public.flo_servicos where nome = p_servico and ativo;
  if v_min is null then return json_build_object('erro', 'servico'); end if;
  if (p_dia + v_hora) < v_agora + interval '1 hour' or p_dia > v_agora::date + 30 then
    return json_build_object('erro', 'antecedencia');
  end if;
  if not exists (select 1 from public.flo_grade(p_dia, v_min) g where g = v_hora) then
    return json_build_object('erro', 'hora');
  end if;
  if length(v_nome) < 2 or length(v_nome) > 70 then return json_build_object('erro', 'nome'); end if;
  if v_tel !~ '^\d{10,11}$' then return json_build_object('erro', 'telefone'); end if;
  if exists (select 1 from public.flo_bloqueados where telefone = v_tel) then
    return json_build_object('erro', 'bloqueado');
  end if;
  if (select count(*) from public.flo_agendamentos
      where telefone = v_tel and status = 'marcado' and dia >= v_agora::date) >= 4 then
    return json_build_object('erro', 'limite');
  end if;
  if (select count(*) from public.flo_agendamentos
      where origem = 'site' and criado_em > now() - interval '1 hour') >= 10 then
    return json_build_object('erro', 'muitos');
  end if;
  for v_prof in
    select q from public.flo_quem_faz(p_servico, p_profissional) q
    where not public.flo_folga_em(p_dia, v_hora, q, v_min)
    order by (select count(*) from public.flo_agendamentos a
              where a.dia = p_dia and a.profissional = q and a.status <> 'cancelado'), random()
  loop
    begin
      insert into public.flo_agendamentos (dia, hora, profissional, servico, duracao_min, nome, telefone)
      values (p_dia, v_hora, v_prof, p_servico, v_min, v_nome, v_tel)
      returning codigo into v_cod;
      return json_build_object('codigo', v_cod, 'profissional', v_prof, 'dia', p_dia, 'hora', p_hora, 'servico', p_servico);
    exception when unique_violation or exclusion_violation then
      if exists (select 1 from public.flo_agendamentos
                 where dia = p_dia and hora = v_hora and telefone = v_tel and status = 'marcado') then
        return json_build_object('erro', 'duplicado');
      end if;
    end;
  end loop;
  return json_build_object('erro', 'ocupado');
end $$;

create or replace function public.flo_cancelar(p_codigo text, p_telefone text) returns json language plpgsql security definer set search_path to 'public' as $$
declare v_id uuid;
begin
  update public.flo_agendamentos
     set status = 'cancelado', cancelado_por = 'cliente', alterado_em = now()
   where codigo = upper(btrim(coalesce(p_codigo, '')))
     and telefone = regexp_replace(coalesce(p_telefone, ''), '\D', '', 'g')
     and status = 'marcado'
     and (dia + hora) > (now() at time zone 'America/Recife')
  returning id into v_id;
  return json_build_object('ok', v_id is not null);
end $$;

create or replace function public.flo_meus(p_itens json) returns table(codigo text, status text, cancelado_por text, dia date, hora text, profissional text, servico text) language sql stable security definer set search_path to 'public' as $$
  select a.codigo, a.status, a.cancelado_por, a.dia, to_char(a.hora, 'HH24:MI'), a.profissional, a.servico
  from (select upper(btrim(x->>'codigo')) as cod, regexp_replace(coalesce(x->>'telefone', ''), '\D', '', 'g') as tel
        from json_array_elements(case when json_typeof(p_itens) = 'array' then p_itens else '[]'::json end) with ordinality as t(x, n)
        where n <= 10) q
  join public.flo_agendamentos a on a.codigo = q.cod and a.telefone = q.tel and q.tel <> '';
$$;

create or replace function public.flo_trava_caixa() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if old.status = 'atendido' and old.valor is not null
     and not coalesce((select (valor)::text::boolean from flo_config where chave = 'caixa_editavel'), false) then
    raise exception 'caixa_fechado: atendimento já fechado no caixa não pode ser alterado' using errcode = 'P0001';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;

create or replace function public.flo_atendido_so_depois() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if new.status = 'atendido' and old.status is distinct from 'atendido'
     and (now() at time zone 'America/Recife') < (new.dia + new.hora + interval '20 minutes') then
    raise exception 'cedo_demais: Atendido só libera 20 minutos depois do horário marcado' using errcode = 'P0001';
  end if;
  return new;
end $$;

create or replace function public.flo_falta_bloqueia() returns trigger language plpgsql security definer set search_path to 'public' as $$
declare v_ant text;
begin
  if new.status = 'faltou' and old.status is distinct from 'faltou' and coalesce(new.telefone, '') ~ '^\d{10,11}$' then
    select status into v_ant from flo_agendamentos
      where telefone = new.telefone and id <> new.id and status in ('atendido', 'faltou')
        and (dia, hora) < (new.dia, new.hora)
      order by dia desc, hora desc limit 1;
    if v_ant = 'faltou' then
      insert into flo_bloqueados (telefone, motivo) values (new.telefone, '2 faltas seguidas') on conflict do nothing;
    end if;
  end if;
  return new;
end $$;

create trigger flo_trava_caixa before delete or update on public.flo_agendamentos for each row execute function public.flo_trava_caixa();
create trigger flo_atendido_so_depois before update on public.flo_agendamentos for each row execute function public.flo_atendido_so_depois();
create trigger flo_falta_bloqueia after update on public.flo_agendamentos for each row execute function public.flo_falta_bloqueia();

-- Permissões: o site (anon) só chama as funções públicas; a equipe logada passa pelas políticas.
revoke all on function public.flo_e_admin(), public.flo_grade(date, integer), public.flo_folga_em(date, time, text, integer), public.flo_quem_faz(text, text),
  public.flo_folgas_site(text, text), public.flo_horarios(date, text, text), public.flo_agendar(date, text, text, text, text, text),
  public.flo_cancelar(text, text), public.flo_meus(json), public.flo_trava_caixa(), public.flo_atendido_so_depois(), public.flo_falta_bloqueia() from public, anon, authenticated;
grant execute on function public.flo_horarios(date, text, text), public.flo_agendar(date, text, text, text, text, text), public.flo_cancelar(text, text),
  public.flo_meus(json), public.flo_folgas_site(text, text) to anon, authenticated;
grant execute on function public.flo_e_admin() to authenticated;

grant select on public.flo_profissionais, public.flo_servicos to anon, authenticated;
grant select on public.flo_admins to authenticated;
grant select, insert, update on public.flo_agendamentos to authenticated;
grant select, insert, delete on public.flo_bloqueados, public.flo_folgas to authenticated;

create policy flo_prof_ler on public.flo_profissionais for select to anon, authenticated using (ativo);
create policy flo_serv_ler on public.flo_servicos for select to anon, authenticated using (ativo);
create policy flo_admins_eu on public.flo_admins for select to authenticated using (user_id = (select auth.uid()));
create policy flo_agend_admin_ler on public.flo_agendamentos for select to authenticated using ((select public.flo_e_admin()));
create policy flo_agend_admin_mudar on public.flo_agendamentos for update to authenticated using ((select public.flo_e_admin())) with check ((select public.flo_e_admin()));
create policy flo_agend_admin_criar on public.flo_agendamentos for insert to authenticated with check ((select public.flo_e_admin()) and origem = 'painel');
create policy flo_bloq_ler on public.flo_bloqueados for select to authenticated using ((select public.flo_e_admin()));
create policy flo_bloq_criar on public.flo_bloqueados for insert to authenticated with check ((select public.flo_e_admin()));
create policy flo_bloq_apagar on public.flo_bloqueados for delete to authenticated using ((select public.flo_e_admin()));
create policy flo_folgas_ler on public.flo_folgas for select to authenticated using ((select public.flo_e_admin()));
create policy flo_folgas_criar on public.flo_folgas for insert to authenticated with check ((select public.flo_e_admin()));
create policy flo_folgas_apagar on public.flo_folgas for delete to authenticated using ((select public.flo_e_admin()));

-- Dados iniciais: TUDO DE EXEMPLO. Ao trocar nomes, serviços ou horários, troque aqui E em site/config.js.
insert into public.flo_expediente (dia_semana, abre, fecha) values (2,'09:00','19:00'),(3,'09:00','19:00'),(4,'09:00','19:00'),(5,'09:00','19:00'),(6,'08:00','18:00');
insert into public.flo_profissionais (nome, especialidade, ordem) values
  ('Marina', 'Corte e cor', 1), ('Dandara', 'Cachos e tranças', 2), ('Júlia', 'Unhas', 3), ('Helena', 'Olhar e maquiagem', 4);
insert into public.flo_servicos (nome, duracao_min, ordem) values
  ('Corte', 60, 1), ('Escova', 60, 2), ('Hidratação', 60, 3), ('Coloração', 120, 4), ('Mechas', 180, 5), ('Corte e finalização de cachos', 120, 6), ('Tranças', 180, 7),
  ('Manicure', 60, 8), ('Pedicure', 60, 9), ('Pé e mão', 120, 10), ('Alongamento em gel', 120, 11),
  ('Design de sobrancelha', 60, 12), ('Sobrancelha com henna', 60, 13), ('Cílios fio a fio', 120, 14), ('Maquiagem', 60, 15), ('Conversa para noivas', 60, 16);
insert into public.flo_prof_servicos (profissional, servico) values
  ('Marina','Corte'),('Marina','Escova'),('Marina','Hidratação'),('Marina','Coloração'),('Marina','Mechas'),
  ('Dandara','Corte'),('Dandara','Escova'),('Dandara','Hidratação'),('Dandara','Corte e finalização de cachos'),('Dandara','Tranças'),
  ('Júlia','Manicure'),('Júlia','Pedicure'),('Júlia','Pé e mão'),('Júlia','Alongamento em gel'),
  ('Helena','Design de sobrancelha'),('Helena','Sobrancelha com henna'),('Helena','Cílios fio a fio'),('Helena','Maquiagem'),('Helena','Conversa para noivas');
insert into public.flo_config (chave, valor) values ('caixa_editavel', 'false');
-- Login do painel: o mesmo usuário provisório "admin" das outras lojas (trocar antes de entregar).
insert into public.flo_admins (user_id, nome) select id, 'admin' from auth.users where email = 'admin@painel.local';
