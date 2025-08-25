-- supabase/migrations/007_fix_invitation_policy.sql

-- Corrección: Permitir a los usuarios actualizar el estado de su propia invitación
-- para poder aceptarla o rechazarla. La migración anterior carecía de esta
-- política de UPDATE.

CREATE POLICY "user_can_update_own_collaboration_status"
ON public.project_collaborators
FOR UPDATE
USING (
  -- El usuario debe ser el que está asociado al registro de colaboración
  auth.uid() = user_id
)
WITH CHECK (
  -- Solo pueden modificar su propio registro
  auth.uid() = user_id
); 