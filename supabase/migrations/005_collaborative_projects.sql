-- supabase/migrations/005_collaborative_projects.sql

-- Primero, creamos la función que buscará los proyectos de un usuario.
-- Esta función combina los proyectos que le pertenecen y en los que colabora.
CREATE OR REPLACE FUNCTION public.get_projects_for_user(p_user_id uuid)
RETURNS SETOF projects
LANGUAGE sql
STABLE
AS $$
    -- Seleccionar proyectos donde el usuario es el dueño (user_id)
    SELECT *
    FROM public.projects
    WHERE user_id = p_user_id
    
    UNION
    
    -- Seleccionar proyectos donde el usuario es un colaborador
    SELECT p.*
    FROM public.projects p
    JOIN public.project_collaborators pc ON p.id = pc.project_id
    WHERE pc.user_id = p_user_id;
$$;

-- A continuación, definimos las políticas de seguridad para la tabla de colaboradores.
-- Esto asegura que solo los usuarios autorizados puedan ver y gestionar las colaboraciones.

-- 1. Permitir al dueño del proyecto ver la lista de colaboradores.
CREATE POLICY "project_owner_can_view_collaborators"
ON public.project_collaborators
FOR SELECT
USING (
  (SELECT user_id FROM public.projects WHERE id = project_id) = auth.uid()
);

-- 2. Permitir al dueño del proyecto añadir nuevos colaboradores.
CREATE POLICY "project_owner_can_add_collaborators"
ON public.project_collaborators
FOR INSERT
WITH CHECK (
  (SELECT user_id FROM public.projects WHERE id = project_id) = auth.uid()
);

-- 3. Permitir al dueño del proyecto eliminar colaboradores.
--    También se permite a un colaborador eliminarse a sí mismo.
CREATE POLICY "project_owner_or_self_can_remove_collaborators"
ON public.project_collaborators
FOR DELETE
USING (
  -- El dueño del proyecto puede eliminar a cualquiera
  (SELECT user_id FROM public.projects WHERE id = project_id) = auth.uid()
  OR
  -- Un colaborador puede eliminarse a sí mismo
  (user_id = auth.uid())
);

-- Función para obtener los perfiles de los colaboradores de un proyecto.
-- Esto simplifica la consulta desde el cliente y evita problemas de tipado.
CREATE OR REPLACE FUNCTION public.get_project_collaborators(p_project_id uuid)
RETURNS TABLE (
    id uuid,
    full_name text,
    email text,
    avatar_url text
)
LANGUAGE sql
STABLE
AS $$
    SELECT
        pr.id,
        pr.full_name,
        pr.email,
        pr.avatar_url
    FROM
        public.project_collaborators pc
    JOIN
        public.profiles pr ON pc.user_id = pr.id
    WHERE
        pc.project_id = p_project_id;
$$; 