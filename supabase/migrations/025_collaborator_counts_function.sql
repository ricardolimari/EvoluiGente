-- ============================================================
-- Função de contagem de colaboradores por empresa (usada no painel
-- /admin, que antes buscava TODOS os colaboradores de TODAS as
-- empresas pra contar em JS). Agregação via SQL — o PostgREST desse
-- projeto tem funções agregadas desabilitadas por padrão
-- (db-aggregates-enabled=false), então o GROUP BY precisa estar
-- dentro de uma função em vez de embutido no select() do client.
-- ============================================================
CREATE OR REPLACE FUNCTION public.collaborator_counts()
RETURNS TABLE(company_id UUID, count BIGINT)
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT company_id, COUNT(*) FROM public.users WHERE role = 'collaborator' GROUP BY company_id;
$$;

REVOKE ALL ON FUNCTION public.collaborator_counts() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.collaborator_counts() TO service_role;
