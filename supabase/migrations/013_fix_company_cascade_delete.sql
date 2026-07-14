-- ============================================================
-- FIX: exclusão de empresa falhava com erro de FK constraint
-- ============================================================
-- Ao excluir uma empresa, o cascade dispara múltiplos caminhos em
-- paralelo (companies -> users, companies -> trails -> enrollments,
-- etc). Algumas FKs sem ON DELETE (NO ACTION) são checadas
-- imediatamente durante a exclusão, antes que o Postgres termine
-- de percorrer todos os caminhos do cascade — mesmo que a linha
-- que referencia esteja marcada para ser apagada na mesma operação.
--
-- Exemplo real: excluir a empresa apaga `users` (via company_id
-- CASCADE) e `enrollments` (via trail_id CASCADE) em paralelo. Se
-- o Postgres remove o usuário antes de remover a matrícula que ele
-- atribuiu, a constraint "enrollments_assigned_by_fkey" (sem ON
-- DELETE) barra a operação, mesmo a matrícula estando prestes a
-- ser apagada também.
--
-- Solução: tornar essas constraints DEFERRABLE INITIALLY DEFERRED,
-- adiando a checagem para o fim da transação — nesse ponto todos
-- os caminhos do cascade já terminaram, então a checagem passa
-- corretamente quando as duas linhas são removidas juntas, e ainda
-- continua bloqueando corretamente exclusões avulsas (ex: apagar
-- um gestor sozinho, sem apagar a empresa, que ainda tenha trilhas
-- criadas por ele).
-- ============================================================

ALTER TABLE public.trails
  DROP CONSTRAINT trails_created_by_fkey,
  ADD CONSTRAINT trails_created_by_fkey
    FOREIGN KEY (created_by) REFERENCES public.users(id)
    DEFERRABLE INITIALLY DEFERRED;

ALTER TABLE public.enrollments
  DROP CONSTRAINT enrollments_assigned_by_fkey,
  ADD CONSTRAINT enrollments_assigned_by_fkey
    FOREIGN KEY (assigned_by) REFERENCES public.users(id)
    DEFERRABLE INITIALLY DEFERRED;

ALTER TABLE public.certificates
  DROP CONSTRAINT certificates_user_id_fkey,
  ADD CONSTRAINT certificates_user_id_fkey
    FOREIGN KEY (user_id) REFERENCES public.users(id)
    DEFERRABLE INITIALLY DEFERRED;

ALTER TABLE public.certificates
  DROP CONSTRAINT certificates_trail_id_fkey,
  ADD CONSTRAINT certificates_trail_id_fkey
    FOREIGN KEY (trail_id) REFERENCES public.trails(id)
    DEFERRABLE INITIALLY DEFERRED;
