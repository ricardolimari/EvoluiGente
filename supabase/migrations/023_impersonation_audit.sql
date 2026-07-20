-- ============================================================
-- Auditoria de impersonação — registra quem impersonou quem e quando
-- ============================================================
-- Antes disso, um admin da plataforma podia impersonar qualquer usuário,
-- inclusive outro admin, sem nenhum rastro. Agora fica registrado, e a
-- rota da API (app/api/admin/impersonate/route.ts) passa a bloquear
-- impersonação de outro admin.

CREATE TABLE public.impersonation_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  target_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  target_email text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_impersonation_logs_actor ON public.impersonation_logs(actor_id);
CREATE INDEX idx_impersonation_logs_target ON public.impersonation_logs(target_id);

-- RLS habilitado sem policies: só o service_role (usado pela rota da API) acessa.
ALTER TABLE public.impersonation_logs ENABLE ROW LEVEL SECURITY;

GRANT ALL ON public.impersonation_logs TO service_role;
