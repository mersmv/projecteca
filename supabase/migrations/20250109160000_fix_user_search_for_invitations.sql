-- =================================================================
-- MIGRACIÓN PARA ARREGLAR BÚSQUEDA DE USUARIOS PARA INVITACIONES
-- =================================================================

-- El problema: Las políticas RLS de profiles no permiten buscar usuarios por email
-- Solución: Crear una función segura que permita esta búsqueda solo para invitaciones

-- PASO 1: Verificar que las políticas básicas de profiles estén en su lugar
DROP POLICY IF EXISTS "Cualquier usuario puede ver todos los perfiles" ON profiles;
DROP POLICY IF EXISTS "Perfiles visibles para usuarios autenticados" ON profiles;
DROP POLICY IF EXISTS "Perfiles visibles para proyectos públicos" ON profiles;

-- Recrear política básica que permite ver perfiles
CREATE POLICY "usuarios_autenticados_pueden_ver_perfiles" ON profiles
FOR SELECT USING (
  -- Usuarios autenticados pueden ver todos los perfiles
  auth.uid() IS NOT NULL
);

-- PASO 2: Crear función segura para buscar usuarios por email para invitaciones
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
AS $$
BEGIN
  -- Verificar que el usuario actual es el dueño del proyecto
  IF NOT EXISTS (
    SELECT 1 FROM projects 
    WHERE id = p_project_id 
    AND user_id = auth.uid()
  ) THEN
    RAISE EXCEPTION 'Solo el propietario del proyecto puede buscar usuarios para invitar';
  END IF;

  -- Buscar el usuario por email
  RETURN QUERY
  SELECT 
    p.id as user_id,
    p.email,
    p.full_name
  FROM profiles p
  WHERE p.email = p_email;
END;
$$;

-- PASO 3: Dar permisos para ejecutar la función
GRANT EXECUTE ON FUNCTION search_user_for_invitation(text, uuid) TO authenticated;

-- PASO 4: Comentario explicativo
COMMENT ON FUNCTION search_user_for_invitation IS 
'Función segura para buscar usuarios por email solo para invitaciones de colaboradores. 
Solo el propietario del proyecto puede usarla.';
