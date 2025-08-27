-- =================================================================
-- FUNCIÓN DE DEBUGGING PARA ENTENDER EL PROBLEMA DE PROFILES
-- =================================================================

-- Crear función de debugging que nos dé información completa
CREATE OR REPLACE FUNCTION debug_profiles_access(p_email text DEFAULT NULL)
RETURNS TABLE (
  debug_info text,
  value text
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    current_user_id uuid;
    total_profiles integer;
    matching_profiles integer;
    policies_count integer;
    rls_enabled boolean;
BEGIN
    -- Obtener información básica
    current_user_id := auth.uid();
    
    -- Contar total de perfiles
    SELECT COUNT(*) FROM profiles INTO total_profiles;
    
    -- Verificar si RLS está habilitado
    SELECT relrowsecurity FROM pg_class WHERE relname = 'profiles' AND relnamespace = (SELECT oid FROM pg_namespace WHERE nspname = 'public') INTO rls_enabled;
    
    -- Contar políticas activas
    SELECT COUNT(*) FROM pg_policies WHERE tablename = 'profiles' AND schemaname = 'public' INTO policies_count;
    
    -- Retornar información de debugging
    RETURN QUERY VALUES 
        ('current_user_id', COALESCE(current_user_id::text, 'NULL')),
        ('total_profiles', total_profiles::text),
        ('rls_enabled', rls_enabled::text),
        ('policies_count', policies_count::text);
    
    -- Si se proporciona email, buscar específicamente
    IF p_email IS NOT NULL THEN
        SELECT COUNT(*) FROM profiles WHERE email = p_email INTO matching_profiles;
        RETURN QUERY VALUES ('matching_profiles_exact', matching_profiles::text);
        
        SELECT COUNT(*) FROM profiles WHERE LOWER(email) = LOWER(p_email) INTO matching_profiles;
        RETURN QUERY VALUES ('matching_profiles_ilike', matching_profiles::text);
    END IF;
    
    -- Listar todas las políticas activas
    FOR debug_info IN 
        SELECT 'policy: ' || policyname 
        FROM pg_policies 
        WHERE tablename = 'profiles' AND schemaname = 'public'
    LOOP
        RETURN QUERY VALUES ('active_policy', debug_info);
    END LOOP;
    
END;
$$;

-- Dar permisos
GRANT EXECUTE ON FUNCTION debug_profiles_access(text) TO authenticated;

-- También crear una función simple para ver perfiles sin restricciones
CREATE OR REPLACE FUNCTION list_all_profiles_debug()
RETURNS TABLE (
  profile_id uuid,
  email text,
  full_name text,
  created_at timestamptz
)
LANGUAGE sql
SECURITY DEFINER
AS $$
    SELECT id, email, full_name, created_at 
    FROM profiles 
    ORDER BY created_at DESC 
    LIMIT 20;
$$;

GRANT EXECUTE ON FUNCTION list_all_profiles_debug() TO authenticated;

-- Comentarios
COMMENT ON FUNCTION debug_profiles_access IS 'Función de debugging para investigar problemas de acceso a profiles';
COMMENT ON FUNCTION list_all_profiles_debug IS 'Lista perfiles sin restricciones RLS para debugging';
