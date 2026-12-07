begin;
alter table public.shop_shipping_rates drop constraint if exists shop_shipping_rates_zone_check;
alter table public.shop_shipping_rates add constraint shop_shipping_rates_zone_check check(zone in ('NI','GB','remote','ROI'));
alter table public.shop_shipping_rates add column if not exists carrier text not null default 'Other', add column if not exists speed text not null default '', add column if not exists volumetric_divisor numeric check(volumetric_divisor>0);
alter table public.shop_orders add column if not exists delivery_country text not null default 'GB' check(delivery_country in ('GB','IE')), add column if not exists delivery_carrier text;
commit;
