-- supabase/migrations/006_invitation_system.sql

-- Creamos el tipo para el estado de la invitación, si no existe ya
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'collaboration_status') THEN
        CREATE TYPE collaboration_status AS ENUM ('pending', 'accepted', 'rejected');
    END IF;
END$$;

-- Alteramos la tabla para añadir la columna de estado, si no existe ya
ALTER TABLE public.project_collaborators
ADD COLUMN IF NOT EXISTS status collaboration_status DEFAULT 'pending';

-- Ahora, actualizamos la función principal para que solo devuelva proyectos
-- donde la colaboración ha sido aceptada.
CREATE OR REPLACE FUNCTION public.get_projects_for_user(p_user_id uuid)
RETURNS SETOF projects
LANGUAGE sql
STABLE
AS $$
    -- Proyectos donde el usuario es el dueño
    SELECT *
    FROM public.projects
    WHERE user_id = p_user_id
    
    UNION
    
    -- Proyectos donde el usuario es un colaborador y ha aceptado
    SELECT p.*
    FROM public.projects p
    JOIN public.project_collaborators pc ON p.id = pc.project_id
    WHERE pc.user_id = p_user_id AND pc.status = 'accepted';
$$;

-- Finalmente, actualizamos las políticas de seguridad para que un usuario
-- pueda ver sus propias invitaciones pendientes.

-- 1. Política para ver colaboradores:
-- Permitir al dueño del proyecto ver a todos los colaboradores (aceptados y pendientes).
-- Permitir a un usuario ver sus propias invitaciones pendientes.
DROP POLICY IF EXISTS "project_owner_can_view_collaborators" ON public.project_collaborators;
CREATE POLICY "view_collaborators_policy"
ON public.project_collaborators
FOR SELECT
USING (
  -- El dueño del proyecto puede ver todo
  (SELECT user_id FROM public.projects WHERE id = project_id) = auth.uid()
  OR
  -- El usuario puede ver sus propias invitaciones
  (user_id = auth.uid())
);

-- Las políticas de INSERT y DELETE ya existentes son adecuadas y no necesitan cambios,
-- ya que el dueño sigue siendo el único que puede añadir/eliminar. 