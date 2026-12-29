create table if not exists public.recent_purchases (
  order_id text primary key,
  username text not null,
  product text not null,
  created_at timestamptz not null default now()
);

alter table public.recent_purchases enable row level security;

create or replace function public.trim_recent_purchases()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.recent_purchases
  where order_id not in (
    select order_id
    from public.recent_purchases
    order by created_at desc, order_id desc
    limit 5
  );
  return null;
end;
$$;

revoke all on function public.trim_recent_purchases() from public, anon, authenticated;

drop trigger if exists trim_recent_purchases_after_insert on public.recent_purchases;
create trigger trim_recent_purchases_after_insert
after insert on public.recent_purchases
for each statement
execute function public.trim_recent_purchases();
