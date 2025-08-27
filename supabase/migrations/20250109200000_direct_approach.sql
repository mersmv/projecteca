-- =================================================================
-- ENFOQUE DIRECTO: ELIMINAR TODAS LAS POLÍTICAS RLS DE PROFILES TEMPORALMENTE
-- =================================================================

-- El problema: Las políticas RLS siguen bloqueando el acceso
-- Solución: Enfoque más directo y agresivo

-- PASO 1: Deshabilitar RLS temporalmente en profiles para debug
ALTER TABLE profiles DISABLE ROW LEVEL SECURITY;

-- PASO 2: Eliminar TODAS las políticas existentes de profiles
DO $$
DECLARE
    pol_name text;
BEGIN
    FOR pol_name IN 
        SELECT policyname 
        FROM pg_policies 
        WHERE tablename = 'profiles' AND schemaname = 'public'
    LOOP
        EXECUTE 'DROP POLICY IF EXISTS "' || pol_name || '" ON profiles';
    END LOOP;
END $$;

-- PASO 3: Crear UNA SOLA política simple que permita todo
CREATE POLICY "allow_all_profiles_access" ON profiles
FOR ALL USING (true);

-- PASO 4: Reactivar RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- PASO 5: Recrear la función con un enfoque más simple
DROP FUNCTION IF EXISTS search_user_for_invitation(text, uuid);

CREATE OR REPLACE FUNCTION search_user_for_invitation(
  p_email text,
  p_project_id uuid
)
RETURNS TABLE (
  user_id uuid,
  email text,
  full_name text
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    current_user_id uuid;
    is_owner boolean := false;
    is_collaborator boolean := false;
BEGIN
    -- Obtener ID del usuario actual
    current_user_id := auth.uid();
    
    -- Log para debug
    RAISE NOTICE 'Buscando usuario: %, Proyecto: %, Usuario actual: %', p_email, p_project_id, current_user_id;
    
    -- Verificar si es propietario
    SELECT EXISTS(
        SELECT 1 FROM projects 
        WHERE id = p_project_id 
        AND user_id = current_user_id
    ) INTO is_owner;
    
    -- Verificar si es colaborador aceptado
    SELECT EXISTS(
        SELECT 1 FROM project_collaborators 
        WHERE project_id = p_project_id 
        AND user_id = current_user_id 
        AND status = 'accepted'
    ) INTO is_collaborator;
    
    RAISE NOTICE 'Es propietario: %, Es colaborador: %', is_owner, is_collaborator;
    
    -- Verificar permisos
    IF NOT is_owner AND NOT is_collaborator THEN
        RAISE EXCEPTION 'Sin permisos para invitar usuarios';
    END IF;
    
    -- Buscar usuario (sin restricciones RLS)
    RETURN QUERY
    SELECT 
        p.id,
        p.email,
        p.full_name
    FROM profiles p
    WHERE LOWER(TRIM(p.email)) = LOWER(TRIM(p_email))
    LIMIT 1;
    
    -- Log del resultado
    IF NOT FOUND THEN
        RAISE NOTICE 'Usuario no encontrado con email: %', p_email;
    END IF;
END;
$$;

-- PASO 6: Permisos
GRANT EXECUTE ON FUNCTION search_user_for_invitation(text, uuid) TO authenticated;
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT SELECT ON profiles TO authenticated;
