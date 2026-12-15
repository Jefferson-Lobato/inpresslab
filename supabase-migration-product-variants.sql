-- INPRESS | Migração para múltiplas fotos por cor e opções por produto
-- Execute uma única vez no Supabase > SQL Editor.
-- Não apaga produtos, administradores, fotos nem políticas existentes.

-- Modelos disponíveis por produto.
ALTER TABLE public.products
ADD COLUMN IF NOT EXISTS models text[] NOT NULL DEFAULT ARRAY['Tradicional']::text[];

-- Normaliza imagens_by_color para que cada cor tenha uma lista JSON de URLs.
-- Valores antigos em texto (uma URL) são convertidos para arrays com um item.
UPDATE public.products AS p
SET images_by_color = COALESCE((
  SELECT jsonb_object_agg(entry.key,
    CASE
      WHEN jsonb_typeof(entry.value) = 'array' THEN entry.value
      WHEN jsonb_typeof(entry.value) = 'string' AND entry.value <> '""'::jsonb
        THEN jsonb_build_array(entry.value #>> '{}')
      ELSE '[]'::jsonb
    END
  )
  FROM jsonb_each(COALESCE(p.images_by_color, '{}'::jsonb)) AS entry
), '{}'::jsonb)
WHERE p.images_by_color IS NOT NULL;

-- Mantém os privilégios já usados pelo painel e não altera RLS.
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON public.products TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.products TO authenticated;

-- Verificação: models deve existir e images_by_color deve continuar JSONB.
SELECT column_name, data_type, udt_name
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'products'
  AND column_name IN ('models', 'images_by_color');
