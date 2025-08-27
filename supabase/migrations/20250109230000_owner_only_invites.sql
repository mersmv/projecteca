-- =================================================================
-- SOLO EL PROPIETARIO PUEDE INVITAR COLABORADORES
-- =================================================================

-- Actualizar la función para que solo permita al propietario invitar
DROP FUNCTION IF EXISTS invite_user_to_project(text, uuid);

CREATE OR REPLACE FUNCTION invite_user_to_project(
  user_email text,
  project_id uuid
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    target_user_id uuid;
    current_user_id uuid;
    is_owner boolean := false;
BEGIN
    current_user_id := auth.uid();
    
    IF current_user_id IS NULL THEN
        RETURN json_build_object('success', false, 'error', 'Usuario no autenticado');
    END IF;
    
    -- SOLO el propietario puede invitar (sin colaboradores)
    SELECT EXISTS(
        SELECT 1 FROM projects 
        WHERE id = project_id 
        AND user_id = current_user_id
    ) INTO is_owner;
    
    IF NOT is_owner THEN
        RETURN json_build_object('success', false, 'error', 'Solo el propietario del proyecto puede invitar colaboradores');
    END IF;
    
    -- Buscar usuario por email
    SELECT id INTO target_user_id
    FROM profiles 
    WHERE email = user_email
    LIMIT 1;
    
    IF target_user_id IS NULL THEN
        RETURN json_build_object('success', false, 'error', 'No se encontró un usuario registrado con ese email');
    END IF;
    
    -- Prevenir auto-invitación
    IF target_user_id = current_user_id THEN
        RETURN json_build_object('success', false, 'error', 'No puedes invitarte a ti mismo al proyecto');
    END IF;
    
    -- Verificar si ya es colaborador
    IF EXISTS(
        SELECT 1 FROM project_collaborators 
        WHERE project_id = project_id AND user_id = target_user_id
    ) THEN
        RETURN json_build_object('success', false, 'error', 'Este usuario ya ha sido invitado al proyecto');
    END IF;
    
    -- Insertar invitación
    INSERT INTO project_collaborators (project_id, user_id, status)
    VALUES (project_id, target_user_id, 'pending');
    
    RETURN json_build_object(
        'success', true, 
        'user_id', target_user_id,
        'message', 'Usuario invitado correctamente'
    );
    
EXCEPTION WHEN OTHERS THEN
    RETURN json_build_object('success', false, 'error', SQLERRM);
END;
$$;

GRANT EXECUTE ON FUNCTION invite_user_to_project(text, uuid) TO authenticated;

-- Actualizar política de project_collaborators para que solo el propietario pueda insertar
DROP POLICY IF EXISTS "project_owner_can_add_collaborators" ON project_collaborators;

CREATE POLICY "only_project_owner_can_add_collaborators" ON project_collaborators
FOR INSERT WITH CHECK (
  auth.uid() IS NOT NULL
  AND EXISTS (
    SELECT 1 FROM projects p
    WHERE p.id = project_collaborators.project_id
      AND p.user_id = auth.uid()
  )
);
