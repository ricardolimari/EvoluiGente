-- ============================================================
-- Gamificação Fase 1: XP + Badges
-- ============================================================

-- 1) XP na tabela de usuários
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS xp INT NOT NULL DEFAULT 0;

-- 2) Catálogo de badges
CREATE TABLE IF NOT EXISTS public.badges (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  description TEXT NOT NULL,
  icon        TEXT NOT NULL,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.badges ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON TABLE public.badges TO authenticated;

DROP POLICY IF EXISTS "badges_authenticated_read" ON public.badges;
CREATE POLICY "badges_authenticated_read"
ON public.badges FOR SELECT TO authenticated USING (true);

-- 3) Badges conquistados por cada usuário
CREATE TABLE IF NOT EXISTS public.user_badges (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES public.users(id)  ON DELETE CASCADE,
  badge_id   TEXT NOT NULL REFERENCES public.badges(id) ON DELETE CASCADE,
  awarded_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (user_id, badge_id)
);

ALTER TABLE public.user_badges ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT ON TABLE public.user_badges TO authenticated;
GRANT ALL             ON TABLE public.user_badges TO service_role;

DROP POLICY IF EXISTS "user_badges_own_read" ON public.user_badges;
CREATE POLICY "user_badges_own_read"
ON public.user_badges FOR SELECT TO authenticated
USING (user_id = auth.uid());

-- 4) Seed do catálogo
INSERT INTO public.badges (id, name, description, icon) VALUES
  ('first_pill',   'Primeira Pílula',  'Concluiu a primeira pílula de aprendizado',  '🌱'),
  ('pills_5',      '5 Pílulas',        'Concluiu 5 pílulas no total',                 '⚡'),
  ('pills_20',     'Vinte Pílulas',    'Concluiu 20 pílulas no total',                '🔥'),
  ('quiz_perfect', 'Quiz Perfeito',    'Tirou 100% em um quiz',                       '🎯'),
  ('first_trail',  'Primeira Trilha',  'Completou a primeira trilha inteira',          '🏆'),
  ('trails_3',     'Trilheiro',        'Completou 3 trilhas inteiras',                '🌟')
ON CONFLICT (id) DO NOTHING;

-- 5) Função SECURITY DEFINER — concede XP e badges
--    Chamada exclusivamente pelo service_role (admin client em API routes).
CREATE OR REPLACE FUNCTION public.award_gamification(
  p_user_id  UUID,
  p_trail_id UUID,
  p_score    INT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_xp         INT  := 10;
  v_new_badges TEXT[] := ARRAY[]::TEXT[];
  v_pill_count BIGINT;
  v_trail_done BOOLEAN := FALSE;
  v_trail_count BIGINT;
  v_rows       INT;
BEGIN
  -- Bônus de XP por nota no quiz
  IF p_score IS NOT NULL THEN
    IF p_score = 100 THEN
      v_xp := v_xp + 20;
    ELSIF p_score >= 80 THEN
      v_xp := v_xp + 10;
    END IF;
  END IF;

  -- Acumula XP base
  UPDATE public.users SET xp = xp + v_xp WHERE id = p_user_id;

  -- Total de pílulas distintas concluídas pelo usuário
  SELECT COUNT(DISTINCT pr.pill_id) INTO v_pill_count
  FROM public.progress pr
  JOIN public.enrollments e ON e.id = pr.enrollment_id
  WHERE e.user_id = p_user_id AND pr.completed = true;

  -- Badge: 1ª pílula
  IF v_pill_count >= 1 THEN
    INSERT INTO public.user_badges (user_id, badge_id) VALUES (p_user_id, 'first_pill')
    ON CONFLICT (user_id, badge_id) DO NOTHING;
    GET DIAGNOSTICS v_rows = ROW_COUNT;
    IF v_rows > 0 THEN v_new_badges := v_new_badges || 'first_pill'; END IF;
  END IF;

  -- Badge: 5 pílulas
  IF v_pill_count >= 5 THEN
    INSERT INTO public.user_badges (user_id, badge_id) VALUES (p_user_id, 'pills_5')
    ON CONFLICT (user_id, badge_id) DO NOTHING;
    GET DIAGNOSTICS v_rows = ROW_COUNT;
    IF v_rows > 0 THEN v_new_badges := v_new_badges || 'pills_5'; END IF;
  END IF;

  -- Badge: 20 pílulas
  IF v_pill_count >= 20 THEN
    INSERT INTO public.user_badges (user_id, badge_id) VALUES (p_user_id, 'pills_20')
    ON CONFLICT (user_id, badge_id) DO NOTHING;
    GET DIAGNOSTICS v_rows = ROW_COUNT;
    IF v_rows > 0 THEN v_new_badges := v_new_badges || 'pills_20'; END IF;
  END IF;

  -- Badge: quiz 100%
  IF p_score = 100 THEN
    INSERT INTO public.user_badges (user_id, badge_id) VALUES (p_user_id, 'quiz_perfect')
    ON CONFLICT (user_id, badge_id) DO NOTHING;
    GET DIAGNOSTICS v_rows = ROW_COUNT;
    IF v_rows > 0 THEN v_new_badges := v_new_badges || 'quiz_perfect'; END IF;
  END IF;

  -- Verifica se o usuário acabou de completar TODAS as pílulas desta trilha
  SELECT (
    NOT EXISTS (
      SELECT 1
      FROM public.pills pi
      JOIN public.modules mo ON mo.id = pi.module_id
      WHERE mo.trail_id = p_trail_id
        AND NOT EXISTS (
          SELECT 1 FROM public.progress pr
          JOIN public.enrollments e ON e.id = pr.enrollment_id
          WHERE e.user_id = p_user_id
            AND e.trail_id = p_trail_id
            AND pr.pill_id = pi.id
            AND pr.completed = true
        )
    )
    AND EXISTS (
      SELECT 1 FROM public.modules mo2
      JOIN public.pills pi2 ON pi2.module_id = mo2.id
      WHERE mo2.trail_id = p_trail_id
    )
  ) INTO v_trail_done;

  IF v_trail_done THEN
    -- Badge: 1ª trilha + bônus de XP
    INSERT INTO public.user_badges (user_id, badge_id) VALUES (p_user_id, 'first_trail')
    ON CONFLICT (user_id, badge_id) DO NOTHING;
    GET DIAGNOSTICS v_rows = ROW_COUNT;
    IF v_rows > 0 THEN
      v_new_badges := v_new_badges || 'first_trail';
      UPDATE public.users SET xp = xp + 50 WHERE id = p_user_id;
      v_xp := v_xp + 50;
    END IF;

    -- Conta total de trilhas completamente concluídas
    SELECT COUNT(*) INTO v_trail_count
    FROM public.enrollments e
    WHERE e.user_id = p_user_id
      AND NOT EXISTS (
        SELECT 1
        FROM public.pills pi
        JOIN public.modules mo ON mo.id = pi.module_id
        WHERE mo.trail_id = e.trail_id
          AND NOT EXISTS (
            SELECT 1 FROM public.progress pr
            WHERE pr.enrollment_id = e.id
              AND pr.pill_id = pi.id
              AND pr.completed = true
          )
      )
      AND EXISTS (
        SELECT 1 FROM public.modules mo2
        JOIN public.pills pi2 ON pi2.module_id = mo2.id
        WHERE mo2.trail_id = e.trail_id
      );

    -- Badge: 3 trilhas
    IF v_trail_count >= 3 THEN
      INSERT INTO public.user_badges (user_id, badge_id) VALUES (p_user_id, 'trails_3')
      ON CONFLICT (user_id, badge_id) DO NOTHING;
      GET DIAGNOSTICS v_rows = ROW_COUNT;
      IF v_rows > 0 THEN v_new_badges := v_new_badges || 'trails_3'; END IF;
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'xp_gained',  v_xp,
    'new_badges', to_jsonb(v_new_badges)
  );
END;
$$;

-- Restringe a chamada ao service_role (nunca ao frontend)
REVOKE ALL   ON FUNCTION public.award_gamification(UUID, UUID, INT) FROM PUBLIC;
REVOKE ALL   ON FUNCTION public.award_gamification(UUID, UUID, INT) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.award_gamification(UUID, UUID, INT) TO service_role;
