-- Jalankan satu kali pada proyek milik pengelola. Akses melalui server Node.
create table if not exists public.patwal_players(player text primary key, name text not null);
alter table public.patwal_players enable row level security;
revoke all on public.patwal_players from anon, authenticated;
grant select,insert,update on public.patwal_players to service_role;
create table if not exists public.results(
 id bigint generated always as identity primary key, player text not null, name text not null,
 city int not null, role int not null, mission int not null, score int not null check(score between 0 and 100),
 time int not null, stars int not null, timed int not null
);
alter table public.results enable row level security;
revoke all on public.results from anon, authenticated;
grant select,insert on public.results to service_role;
create index if not exists by_player on public.results(player,city,role);
create or replace function public.patwal_top(region int,job int,race int,pg int)
returns table(name text,city int,role int,mission int,score int,time int,stars int,timed int)
language sql stable security invoker set search_path=public as $$
 with best as (
 select r.*,row_number() over(partition by r.player order by r.score desc,r.time,r.id) pos
 from public.results r where (region=-1 or r.city=region) and (job=-1 or r.role=job) and (race=-1 or r.timed=race))
 select coalesce(p.name,b.name),b.city,b.role,b.mission,b.score,b.time,b.stars,b.timed
 from best b left join public.patwal_players p on p.player=b.player where b.pos=1 order by b.score desc,b.time,b.id limit 21 offset pg*20
$$;
revoke execute on function public.patwal_top(int,int,int,int) from public,anon,authenticated;
grant execute on function public.patwal_top(int,int,int,int) to service_role;
