-- Crear sistema de puntuación para proyectos públicos
-- Solo proyectos públicos completados pueden ser puntuados

-- Tabla de ratings
CREATE TABLE project_ratings (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment TEXT, -- Comentario opcional con la puntuación
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Un usuario solo puede puntuar una vez cada proyecto
  UNIQUE(project_id, user_id)
);

-- Índices para mejorar performance
CREATE INDEX idx_project_ratings_project_id ON project_ratings(project_id);
CREATE INDEX idx_project_ratings_user_id ON project_ratings(user_id);
CREATE INDEX idx_project_ratings_rating ON project_ratings(rating);

-- Políticas RLS
ALTER TABLE project_ratings ENABLE ROW LEVEL SECURITY;

-- Todos pueden ver los ratings de proyectos públicos
CREATE POLICY "anyone_can_view_public_project_ratings"
ON project_ratings
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM projects 
    WHERE id = project_ratings.project_id 
    AND is_public = true 
    AND status = 'completed'
  )
);

-- Solo usuarios autenticados pueden crear ratings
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
);

-- Los usuarios pueden actualizar sus propios ratings
CREATE POLICY "users_can_update_their_own_ratings"
ON project_ratings
FOR UPDATE
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Los usuarios pueden eliminar sus propios ratings
CREATE POLICY "users_can_delete_their_own_ratings"
ON project_ratings
FOR DELETE
USING (auth.uid() = user_id);

-- Función para obtener estadísticas de rating de un proyecto
CREATE OR REPLACE FUNCTION get_project_rating_stats(p_project_id UUID)
RETURNS JSON
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
    rating_stats JSON;
BEGIN
    SELECT json_build_object(
        'average_rating', COALESCE(ROUND(AVG(rating)::numeric, 1), 0),
        'total_ratings', COUNT(*),
        'rating_distribution', json_build_object(
            '5_star', COUNT(*) FILTER (WHERE rating = 5),
            '4_star', COUNT(*) FILTER (WHERE rating = 4),
            '3_star', COUNT(*) FILTER (WHERE rating = 3),
            '2_star', COUNT(*) FILTER (WHERE rating = 2),
            '1_star', COUNT(*) FILTER (WHERE rating = 1)
        )
    )
    INTO rating_stats
    FROM project_ratings
    WHERE project_id = p_project_id;
    
    RETURN rating_stats;
END;
$$;

-- Función para obtener el rating de un usuario para un proyecto específico
CREATE OR REPLACE FUNCTION get_user_project_rating(p_project_id UUID, p_user_id UUID)
RETURNS JSON
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
    user_rating JSON;
BEGIN
    SELECT json_build_object(
        'rating', rating,
        'comment', comment,
        'created_at', created_at,
        'updated_at', updated_at
    )
    INTO user_rating
    FROM project_ratings
    WHERE project_id = p_project_id AND user_id = p_user_id;
    
    RETURN user_rating;
END;
$$;

-- Función para crear o actualizar un rating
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
        AND user_id != p_user_id -- No puedes puntuar tus propios proyectos
    ) THEN
        RETURN json_build_object(
            'success', false,
            'error', 'Solo puedes puntuar proyectos públicos completados que no sean tuyos'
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
GRANT EXECUTE ON FUNCTION get_project_rating_stats(UUID) TO authenticated, anon;
GRANT EXECUTE ON FUNCTION get_user_project_rating(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION upsert_project_rating(UUID, UUID, INTEGER, TEXT) TO authenticated;
