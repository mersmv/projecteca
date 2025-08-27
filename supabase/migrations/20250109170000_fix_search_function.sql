-- =================================================================
-- MIGRACIÓN PARA ARREGLAR LA FUNCIÓN DE BÚSQUEDA DE USUARIOS
-- =================================================================

-- El problema: La función anterior tiene ambigüedad en "user_id"
-- Solución: Corregir la función con nombres únicos

-- PASO 1: Eliminar la función anterior
DROP FUNCTION IF EXISTS search_user_for_invitation(text, uuid);

-- PASO 2: Crear la función corregida sin ambigüedades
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
    SELECT 1 FROM projects proj
    WHERE proj.id = p_project_id 
    AND proj.user_id = auth.uid()
  ) THEN
    RAISE EXCEPTION 'Solo el propietario del proyecto puede buscar usuarios para invitar';
  END IF;

  -- Buscar el usuario por email (usando alias claros para evitar ambigüedad)
  RETURN QUERY
  SELECT 
    profile.id as user_id,
    profile.email,
    profile.full_name
  FROM profiles profile
  WHERE profile.email = p_email;
END;
$$;

-- PASO 3: Dar permisos para ejecutar la función
GRANT EXECUTE ON FUNCTION search_user_for_invitation(text, uuid) TO authenticated;

-- PASO 4: Comentario explicativo
COMMENT ON FUNCTION search_user_for_invitation IS 
'Función segura para buscar usuarios por email solo para invitaciones de colaboradores. 
Solo el propietario del proyecto puede usarla. Versión corregida sin ambigüedades.';
