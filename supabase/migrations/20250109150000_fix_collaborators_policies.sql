-- =================================================================
-- MIGRACIÓN PARA ARREGLAR POLÍTICAS DE PROJECT_COLLABORATORS
-- =================================================================

-- La migración anterior eliminó políticas de recursión pero no recreó
-- las políticas necesarias para project_collaborators
-- Esto causa que los usuarios no puedan insertar nuevos colaboradores

-- PASO 1: Eliminar políticas existentes de project_collaborators (por si acaso)
DROP POLICY IF EXISTS "view_collaborators_policy" ON project_collaborators;
DROP POLICY IF EXISTS "project_owner_can_add_collaborators" ON project_collaborators;
DROP POLICY IF EXISTS "project_owner_or_self_can_remove_collaborators" ON project_collaborators;
DROP POLICY IF EXISTS "user_can_update_own_collaboration_status" ON project_collaborators;

-- PASO 2: Asegurar que RLS está habilitado
ALTER TABLE project_collaborators ENABLE ROW LEVEL SECURITY;

-- PASO 3: Política para VER colaboradores
-- Permitir al dueño del proyecto ver todos los colaboradores
-- Permitir a un usuario ver sus propias invitaciones
CREATE POLICY "view_collaborators_policy" ON project_collaborators
FOR SELECT USING (
  -- El dueño del proyecto puede ver todos los colaboradores
  EXISTS (
    SELECT 1 FROM projects p
    WHERE p.id = project_collaborators.project_id
      AND p.user_id = auth.uid()
  )
  OR
  -- Un usuario puede ver sus propias invitaciones
  (auth.uid() = project_collaborators.user_id)
);

-- PASO 4: Política para INSERTAR colaboradores (ESTA ES LA CLAVE)
-- Solo el dueño del proyecto puede invitar colaboradores
CREATE POLICY "project_owner_can_add_collaborators" ON project_collaborators
FOR INSERT WITH CHECK (
  auth.uid() IS NOT NULL
  AND EXISTS (
    SELECT 1 FROM projects p
    WHERE p.id = project_collaborators.project_id
      AND p.user_id = auth.uid()
  )
);

-- PASO 5: Política para ACTUALIZAR estado de colaboración
-- Permite a un usuario aceptar/rechazar sus propias invitaciones
CREATE POLICY "user_can_update_own_collaboration_status" ON project_collaborators
FOR UPDATE USING (
  auth.uid() = project_collaborators.user_id
) WITH CHECK (
  auth.uid() = project_collaborators.user_id
);

-- PASO 6: Política para ELIMINAR colaboradores
-- El dueño del proyecto puede eliminar cualquier colaborador
-- Un colaborador puede eliminarse a sí mismo
CREATE POLICY "project_owner_or_self_can_remove_collaborators" ON project_collaborators
FOR DELETE USING (
  -- El dueño del proyecto puede eliminar a cualquiera
  EXISTS (
    SELECT 1 FROM projects p
    WHERE p.id = project_collaborators.project_id
      AND p.user_id = auth.uid()
  )
  OR
  -- Un colaborador puede eliminarse a sí mismo
  (auth.uid() = project_collaborators.user_id)
);
