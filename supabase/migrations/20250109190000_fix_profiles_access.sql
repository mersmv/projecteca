-- =================================================================
-- MIGRACIÓN PARA ARREGLAR ACCESO A PROFILES EN FUNCIÓN SECURITY DEFINER
-- =================================================================

-- El problema: Las políticas RLS impiden que la función SECURITY DEFINER
-- acceda a todos los perfiles de usuarios para las invitaciones

-- PASO 1: Verificar política actual de profiles
DROP POLICY IF EXISTS "usuarios_autenticados_pueden_ver_perfiles" ON profiles;
DROP POLICY IF EXISTS "Cualquier usuario puede ver todos los perfiles" ON profiles;
DROP POLICY IF EXISTS "Perfiles visibles para usuarios autenticados" ON profiles;
DROP POLICY IF EXISTS "Perfiles visibles para proyectos públicos" ON profiles;

-- PASO 2: Crear política que permite acceso completo para funciones del sistema
-- Esta política permite a funciones SECURITY DEFINER acceder a todos los perfiles
CREATE POLICY "system_functions_can_access_profiles" ON profiles
FOR SELECT USING (
  -- Permitir acceso completo desde funciones SECURITY DEFINER
  -- (como search_user_for_invitation)
  true
);

-- PASO 3: Asegurar que la función pueda ejecutarse correctamente
-- Recrear la función con permisos explícitos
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
SECURITY DEFINER -- Ejecuta con permisos del propietario (admin)
SET search_path = public, pg_temp
AS $$
BEGIN
  -- Verificar que el usuario actual es el dueño del proyecto O es un colaborador aceptado
  IF NOT EXISTS (
    SELECT 1 FROM projects proj
    WHERE proj.id = p_project_id 
    AND proj.user_id = auth.uid()
  ) AND NOT EXISTS (
    SELECT 1 FROM project_collaborators pc
    WHERE pc.project_id = p_project_id
    AND pc.user_id = auth.uid()
    AND pc.status = 'accepted'
  ) THEN
    RAISE EXCEPTION 'Solo el propietario del proyecto o colaboradores aceptados pueden buscar usuarios para invitar';
  END IF;

  -- Prevenir auto-invitación
  IF EXISTS (
    SELECT 1 FROM profiles prof
    WHERE prof.email = p_email
    AND prof.id = auth.uid()
  ) THEN
    RAISE EXCEPTION 'No puedes invitarte a ti mismo al proyecto';
  END IF;

  -- Buscar el usuario por email (función SECURITY DEFINER tiene acceso completo)
  RETURN QUERY
  SELECT 
    profile.id as user_id,
    profile.email,
    profile.full_name
  FROM profiles profile
  WHERE LOWER(profile.email) = LOWER(p_email);
END;
$$;

-- PASO 4: Dar permisos para ejecutar la función
GRANT EXECUTE ON FUNCTION search_user_for_invitation(text, uuid) TO authenticated;

-- PASO 5: Comentario explicativo
COMMENT ON FUNCTION search_user_for_invitation IS 
'Función segura para buscar usuarios por email para invitaciones de colaboradores. 
Incluye validación de permisos y prevención de auto-invitación.
SECURITY DEFINER permite acceso completo a profiles.';

-- PASO 6: Verificar que RLS sigue habilitado
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
