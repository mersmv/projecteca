-- =================================================================
-- MIGRACIÓN PARA PERMITIR A COLABORADORES BUSCAR USUARIOS
-- =================================================================

-- El problema: La función solo permite al propietario buscar usuarios
-- Solución: Permitir también a colaboradores aceptados

-- PASO 1: Eliminar la función anterior
DROP FUNCTION IF EXISTS search_user_for_invitation(text, uuid);

-- PASO 2: Crear la función que permite propietarios Y colaboradores aceptados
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

  -- Buscar el usuario por email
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
'Función segura para buscar usuarios por email para invitaciones de colaboradores. 
Permite uso por propietarios del proyecto y colaboradores aceptados.';
