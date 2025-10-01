-- Arreglar sistema de ratings para prevenir que colaboradores puedan votar
-- Solo usuarios que NO sean dueños NI colaboradores pueden votar

-- Primero, eliminamos la política de INSERT existente
DROP POLICY IF EXISTS "authenticated_users_can_rate_public_projects" ON project_ratings;

-- Recreamos la política con verificación de colaboradores
CREATE POLICY "authenticated_users_can_rate_public_projects"
ON project_ratings
FOR INSERT
WITH CHECK (
  auth.uid() IS NOT NULL
  AND EXISTS (
    SELECT 1 FROM projects 
    WHERE id = project_ratings.project_id 
    AND is_public = true 
    AND status = 'completed'
    AND user_id != auth.uid() -- No puedes puntuar tus propios proyectos
  )
  -- Verificar que NO sea colaborador del proyecto
  AND NOT EXISTS (
    SELECT 1 FROM project_collaborators
    WHERE project_id = project_ratings.project_id
    AND user_id = auth.uid()
    AND status = 'accepted'
  )
);

-- Actualizar la función upsert_project_rating para verificar colaboradores
CREATE OR REPLACE FUNCTION upsert_project_rating(
    p_project_id UUID,
    p_user_id UUID,
    p_rating INTEGER,
    p_comment TEXT DEFAULT NULL
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    result JSON;
BEGIN
    -- Verificar que el proyecto existe, es público y está completado
    IF NOT EXISTS (
        SELECT 1 FROM projects 
        WHERE id = p_project_id 
        AND is_public = true 
        AND status = 'completed'
    ) THEN
        RETURN json_build_object(
            'success', false,
            'error', 'Solo puedes puntuar proyectos públicos completados'
        );
    END IF;

    -- Verificar que NO es el dueño del proyecto
    IF EXISTS (
        SELECT 1 FROM projects 
        WHERE id = p_project_id 
        AND user_id = p_user_id
    ) THEN
        RETURN json_build_object(
            'success', false,
            'error', 'No puedes puntuar tu propio proyecto'
        );
    END IF;

    -- Verificar que NO es colaborador del proyecto
    IF EXISTS (
        SELECT 1 FROM project_collaborators
        WHERE project_id = p_project_id
        AND user_id = p_user_id
        AND status = 'accepted'
    ) THEN
        RETURN json_build_object(
            'success', false,
            'error', 'Los colaboradores no pueden puntuar este proyecto'
        );
    END IF;

    -- Verificar que el rating está en rango válido
    IF p_rating < 1 OR p_rating > 5 THEN
        RETURN json_build_object(
            'success', false,
            'error', 'El rating debe estar entre 1 y 5 estrellas'
        );
    END IF;

    -- Insertar o actualizar el rating
    INSERT INTO project_ratings (project_id, user_id, rating, comment)
    VALUES (p_project_id, p_user_id, p_rating, p_comment)
    ON CONFLICT (project_id, user_id)
    DO UPDATE SET 
        rating = EXCLUDED.rating,
        comment = EXCLUDED.comment,
        updated_at = NOW();

    RETURN json_build_object(
        'success', true,
        'message', 'Rating guardado correctamente'
    );

EXCEPTION WHEN OTHERS THEN
    RETURN json_build_object(
        'success', false,
        'error', SQLERRM
    );
END;
$$;

-- Conceder permisos
GRANT EXECUTE ON FUNCTION upsert_project_rating(UUID, UUID, INTEGER, TEXT) TO authenticated;

