-- ============================================================
-- Sugestões de melhoria enviadas por colaboradores e gestores
-- ============================================================

CREATE TABLE public.improvement_suggestions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  company_id uuid REFERENCES public.companies(id) ON DELETE CASCADE,
  message text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.improvement_suggestions ENABLE ROW LEVEL SECURITY;

-- Qualquer usuário autenticado pode enviar sua própria sugestão
CREATE POLICY "insert_own_suggestion" ON public.improvement_suggestions
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

-- O próprio autor pode ver suas sugestões
CREATE POLICY "select_own_suggestion" ON public.improvement_suggestions
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

GRANT SELECT, INSERT ON public.improvement_suggestions TO authenticated;
GRANT ALL ON public.improvement_suggestions TO service_role;
