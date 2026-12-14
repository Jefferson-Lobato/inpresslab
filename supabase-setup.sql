-- INPRESS | Estrutura inicial do banco Supabase
-- Execute este arquivo no Supabase: SQL Editor > New query > Run.

create extension if not exists pgcrypto;

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null,
  price text not null,
  description text not null default '',
  badge text not null default '',
  colors text[] not null default array['Preta','Branca','Cinza','Marrom','Azul-marinho','Verde']::text[],
  sizes text[] not null default array['P','M','G','GG','G1','G2']::text[],
  image_url text,
  images_by_color jsonb not null default '{}'::jsonb,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;
alter table public.products enable row level security;

drop policy if exists "Admins can read own admin record" on public.admin_users;
create policy "Admins can read own admin record" on public.admin_users
for select to authenticated using (user_id = auth.uid());

drop policy if exists "Public can read active products" on public.products;
create policy "Public can read active products" on public.products
for select to anon, authenticated using (is_active = true or exists (
  select 1 from public.admin_users au where au.user_id = auth.uid()
));

drop policy if exists "Admins can insert products" on public.products;
create policy "Admins can insert products" on public.products
for insert to authenticated with check (exists (
  select 1 from public.admin_users au where au.user_id = auth.uid()
));

drop policy if exists "Admins can update products" on public.products;
create policy "Admins can update products" on public.products
for update to authenticated using (exists (
  select 1 from public.admin_users au where au.user_id = auth.uid()
)) with check (exists (
  select 1 from public.admin_users au where au.user_id = auth.uid()
));

drop policy if exists "Admins can delete products" on public.products;
create policy "Admins can delete products" on public.products
for delete to authenticated using (exists (
  select 1 from public.admin_users au where au.user_id = auth.uid()
));

-- Bucket público para que as fotos cadastradas apareçam na vitrine.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 6291456, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = true, file_size_limit = 6291456,
  allowed_mime_types = array['image/jpeg','image/png','image/webp'];

drop policy if exists "Public can view product images" on storage.objects;
create policy "Public can view product images" on storage.objects
for select to anon, authenticated using (bucket_id = 'product-images');

drop policy if exists "Admins can upload product images" on storage.objects;
create policy "Admins can upload product images" on storage.objects
for insert to authenticated with check (bucket_id = 'product-images' and exists (
  select 1 from public.admin_users au where au.user_id = auth.uid()
));

drop policy if exists "Admins can update product images" on storage.objects;
create policy "Admins can update product images" on storage.objects
for update to authenticated using (bucket_id = 'product-images' and exists (
  select 1 from public.admin_users au where au.user_id = auth.uid()
)) with check (bucket_id = 'product-images' and exists (
  select 1 from public.admin_users au where au.user_id = auth.uid()
));

drop policy if exists "Admins can delete product images" on storage.objects;
create policy "Admins can delete product images" on storage.objects
for delete to authenticated using (bucket_id = 'product-images' and exists (
  select 1 from public.admin_users au where au.user_id = auth.uid()
));

-- Cadastro inicial dos oito produtos que já existiam na vitrine.
insert into public.products (name, category, price, description, badge, colors, sizes, image_url, sort_order)
select seed.name, seed.category, seed.price, seed.description, seed.badge,
  array['Preta','Branca','Cinza','Marrom','Azul-marinho','Verde']::text[],
  array['P','M','G','GG','G1','G2']::text[], seed.image_url, seed.sort_order
from (values
 ('OVERSIZED LISA','Streetwear','R$ 99,00','Camiseta oversized lisa, confortável e versátil.','ESSENCIAL','',1),
 ('KIT 3 OVERSIZED','Streetwear','R$ 199,00','Kit com três camisetas oversized lisas. Escolha suas cores no atendimento.','KIT ECONÔMICO','',2),
 ('OVERSIZED PREMIUM','Minimalistas','R$ 99,00','Camiseta oversized de visual minimalista e acabamento premium.','PREMIUM','',3),
 ('PERSONALIZADA DTF','Personalize','R$ 119,00','Camiseta preta personalizada com sua estampa. O valor pode variar conforme a arte e o tamanho da impressão.','PERSONALIZE','',4),
 ('STREET GRAPHIC','Streetwear','A partir de R$ 119,00','Camiseta streetwear com estampa autoral. Consulte opções de arte e cores.','ESTAMPA AUTORAL','',5),
 ('GEEK CULT','Geek','A partir de R$ 119,00','Uma camiseta para mostrar suas referências e universos favoritos.','GEEK','',6),
 ('GARAGE CLUB','Carros','A partir de R$ 119,00','Estampa inspirada na cultura automotiva. Personalização sob demanda.','AUTOMOTIVO','',7),
 ('FÉ E PROPÓSITO','Religiosas','A partir de R$ 119,00','Camiseta com mensagem de fé, com opções de cor e estampa.','RELIGIOSA','image/produtos/religiosas/fe-e-proposito.jpg',8)
) as seed(name,category,price,description,badge,image_url,sort_order)
where not exists (select 1 from public.products p where p.name = seed.name and p.category = seed.category);

-- Depois de criar seu usuário em Authentication > Users, copie o UUID dele e execute:
-- insert into public.admin_users (user_id) values ('COLE-AQUI-O-UUID-DO-SEU-USUARIO');
