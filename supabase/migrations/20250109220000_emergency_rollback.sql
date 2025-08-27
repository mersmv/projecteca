-- =================================================================
-- ROLLBACK DE EMERGENCIA: RESTAURAR CONFIGURACIÓN SEGURA DE PROFILES
-- =================================================================

-- PASO 1: Eliminar las funciones de debugging que pueden estar causando problemas
DROP FUNCTION IF EXISTS debug_profiles_access(text);
DROP FUNCTION IF EXISTS list_all_profiles_debug();
DROP FUNCTION IF EXISTS search_user_for_invitation(text, uuid);

-- PASO 2: Limpiar todas las políticas problemáticas de profiles
DROP POLICY IF EXISTS "allow_all_profiles_access" ON profiles;
DROP POLICY IF EXISTS "system_functions_can_access_profiles" ON profiles;

-- PASO 3: Restaurar políticas RLS seguras y estables para profiles
CREATE POLICY "authenticated_users_can_view_profiles" ON profiles
FOR SELECT USING (
  -- Los usuarios autenticados pueden ver todos los perfiles
  auth.uid() IS NOT NULL
);

CREATE POLICY "users_can_insert_own_profile" ON profiles
FOR INSERT WITH CHECK (
  -- Solo pueden insertar su propio perfil
  auth.uid() = id
);

CREATE POLICY "users_can_update_own_profile" ON profiles
FOR UPDATE USING (
  -- Solo pueden actualizar su propio perfil
  auth.uid() = id
);

-- PASO 4: Asegurar que RLS está habilitado correctamente
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- PASO 5: Crear función simple y segura para invitaciones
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
    result json;
BEGIN
    -- Obtener usuario actual
    current_user_id := auth.uid();
    
    IF current_user_id IS NULL THEN
        RETURN json_build_object('success', false, 'error', 'Usuario no autenticado');
    END IF;
    
    -- Verificar si es propietario del proyecto
    SELECT EXISTS(
        SELECT 1 FROM projects 
        WHERE id = project_id 
        AND user_id = current_user_id
    ) INTO is_owner;
    
    IF NOT is_owner THEN
        RETURN json_build_object('success', false, 'error', 'Solo el propietario puede invitar usuarios');
    END IF;
    
    -- Buscar usuario por email
    SELECT id INTO target_user_id
    FROM profiles 
    WHERE email = user_email
    LIMIT 1;
    
    IF target_user_id IS NULL THEN
        RETURN json_build_object('success', false, 'error', 'Usuario no encontrado');
    END IF;
    
    -- Verificar que no se invite a sí mismo
    IF target_user_id = current_user_id THEN
        RETURN json_build_object('success', false, 'error', 'No puedes invitarte a ti mismo');
    END IF;
    
    -- Insertar invitación
    INSERT INTO project_collaborators (project_id, user_id, status)
    VALUES (project_id, target_user_id, 'pending')
    ON CONFLICT (project_id, user_id) DO NOTHING;
    
    RETURN json_build_object(
        'success', true, 
        'user_id', target_user_id,
        'message', 'Usuario invitado correctamente'
    );
    
EXCEPTION WHEN OTHERS THEN
    RETURN json_build_object('success', false, 'error', SQLERRM);
END;
$$;

-- PASO 6: Dar permisos
GRANT EXECUTE ON FUNCTION invite_user_to_project(text, uuid) TO authenticated;
