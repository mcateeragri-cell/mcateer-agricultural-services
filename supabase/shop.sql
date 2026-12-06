create table if not exists shop_suppliers(id uuid primary key default gen_random_uuid(),name text unique not null,markup numeric not null default 30 check(markup between 0 and 1000),active boolean default true);
insert into shop_suppliers(name) values ('Vicary Plant'),('QTP'),('Kramp'),('GRANIT'),('Sparex') on conflict do nothing;
create table if not exists shop_products(id uuid primary key default gen_random_uuid(),sku text unique not null,name text not null,category text not null,manufacturer text default '',compatibility text default '',description text default '',image text default '',supplier_id uuid references shop_suppliers(id),trade_pence integer not null check(trade_pence>=0),markup numeric check(markup between 0 and 1000),stock integer not null default 0 check(stock>=0),active boolean not null default false);
create table if not exists shop_orders(id uuid primary key default gen_random_uuid(),created_at timestamptz default now(),email text not null,items jsonb not null,total_pence integer not null,status text not null default 'pending',stripe_session text unique,shipping jsonb,tracking text default '');
create table if not exists shop_requests(id uuid primary key default gen_random_uuid(),created_at timestamptz default now(),name text not null,email text not null,machine text not null,details text not null,status text default 'new');
alter table shop_suppliers enable row level security;
alter table shop_products enable row level security;
alter table shop_orders enable row level security;
alter table shop_requests enable row level security;
revoke all on shop_suppliers,shop_products,shop_orders,shop_requests from anon,authenticated;
-- Payment recording is idempotent. Stock is decremented once; concurrent orders may require manual fulfilment review.
create or replace function shop_mark_paid(order_id uuid,session_id text,amount integer,delivery jsonb) returns void language plpgsql security invoker set search_path=public as $$
declare o shop_orders%rowtype; i jsonb; shortage boolean:=false;
begin
 select * into o from shop_orders where id=order_id for update;
 if not found or o.stripe_session is distinct from session_id or o.total_pence<>amount then raise exception 'Payment mismatch'; end if;
 if o.status<>'pending' then return; end if;
 for i in select * from jsonb_array_elements(o.items) loop
 update shop_products set stock=stock-(i->>'quantity')::integer where id=(i->>'id')::uuid and stock>=(i->>'quantity')::integer;
 if not found then shortage:=true; end if;
 end loop;
 update shop_orders set status=case when shortage then 'paid_stock_review' else 'paid' end,shipping=delivery where id=order_id;
end;$$;
revoke all on function shop_mark_paid(uuid,text,integer,jsonb) from public,anon,authenticated;
grant execute on function shop_mark_paid(uuid,text,integer,jsonb) to service_role;

-- Explicit server-only table privileges for new projects.
grant usage on schema public to service_role;
grant select, insert, update on public.shop_suppliers, public.shop_products, public.shop_orders, public.shop_requests to service_role;
