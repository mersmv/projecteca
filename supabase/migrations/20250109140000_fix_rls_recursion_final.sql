-- =================================================================
-- MIGRACIÓN PARA ELIMINAR RECURSIÓN INFINITA EN POLÍTICAS RLS
-- =================================================================

-- PASO 1: Eliminar TODAS las políticas existentes de la tabla projects
DROP POLICY IF EXISTS "Permitir acceso anónimo a proyectos públicos" ON projects;
DROP POLICY IF EXISTS "Permitir a usuarios autenticados ver sus proyectos y colaboraciones" ON projects;
DROP POLICY IF EXISTS "Permitir a usuarios autenticados ver sus proyectos y colaboraci" ON projects;
DROP POLICY IF EXISTS "Permitir lectura de proyectos públicos o a miembros" ON projects;
DROP POLICY IF EXISTS "Permitir ver proyectos públicos, propios o de colaborador" ON projects;
DROP POLICY IF EXISTS "Permitir lectura pública de proyectos marcados como públicos" ON projects;
DROP POLICY IF EXISTS "Permitir a usuarios autenticados ver sus proyectos y los comple" ON projects;
DROP POLICY IF EXISTS "Ver proyectos públicos y propios" ON projects;
DROP POLICY IF EXISTS "Todos pueden ver proyectos públicos" ON projects;
DROP POLICY IF EXISTS "Los usuarios pueden crear sus propios proyectos" ON projects;
DROP POLICY IF EXISTS "Los usuarios pueden actualizar sus propios proyectos" ON projects;
DROP POLICY IF EXISTS "Los usuarios pueden eliminar sus propios proyectos" ON projects;

-- PASO 2: Eliminar la función que causa recursión
DROP FUNCTION IF EXISTS is_project_member(uuid);

-- PASO 3: Crear política SIMPLE para acceso público (SIN recursión)
-- Esta política permite a CUALQUIER USUARIO ver proyectos marcados como públicos
CREATE POLICY "public_projects_read" ON projects
FOR SELECT USING (is_public = true);

-- PASO 4: Crear política SIMPLE para usuarios autenticados (SIN recursión)
-- Esta política permite a usuarios logueados ver sus propios proyectos
CREATE POLICY "own_projects_read" ON projects
FOR SELECT USING (
  auth.uid() IS NOT NULL 
  AND auth.uid() = user_id
);

-- PASO 5: Crear política SIMPLE para colaboradores (SIN recursión)
-- Esta política permite ver proyectos donde el usuario es colaborador
CREATE POLICY "collaborator_projects_read" ON projects
FOR SELECT USING (
  auth.uid() IS NOT NULL 
  AND EXISTS (
    SELECT 1 FROM project_collaborators pc
    WHERE pc.project_id = projects.id
      AND pc.user_id = auth.uid()
      AND pc.status = 'accepted'
  )
);

-- PASO 6: Asegurar que RLS está habilitado
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;

-- PASO 7: Políticas para otras operaciones (CREATE, UPDATE, DELETE)
CREATE POLICY "users_can_create_projects" ON projects
FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "users_can_update_own_projects" ON projects
FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "users_can_delete_own_projects" ON projects
FOR DELETE USING (auth.uid() = user_id);

-- PASO 8: Arreglar políticas de tablas relacionadas
-- Archivos de proyectos
DROP POLICY IF EXISTS "Permitir acceso anónimo a archivos de proyectos públicos" ON project_files;
DROP POLICY IF EXISTS "Permitir a usuarios autenticados ver archivos de sus proyectos" ON project_files;
DROP POLICY IF EXISTS "Ver archivos de proyectos accesibles" ON project_files;

CREATE POLICY "public_project_files_read" ON project_files
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM projects p
    WHERE p.id = project_files.project_id
      AND p.is_public = true
  )
);

CREATE POLICY "own_project_files_read" ON project_files
FOR SELECT USING (
  auth.uid() IS NOT NULL
  AND EXISTS (
    SELECT 1 FROM projects p
    WHERE p.id = project_files.project_id
      AND p.user_id = auth.uid()
  )
);

-- Comentarios
DROP POLICY IF EXISTS "Permitir acceso anónimo a comentarios de proyectos públicos" ON comments;
DROP POLICY IF EXISTS "Permitir a usuarios autenticados ver comentarios de sus proyect" ON comments;
DROP POLICY IF EXISTS "Ver comentarios de proyectos accesibles" ON comments;

CREATE POLICY "public_project_comments_read" ON comments
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM projects p
    WHERE p.id = comments.project_id
      AND p.is_public = true
  )
);

CREATE POLICY "own_project_comments_read" ON comments
FOR SELECT USING (
  auth.uid() IS NOT NULL
  AND EXISTS (
    SELECT 1 FROM projects p
    WHERE p.id = comments.project_id
      AND p.user_id = auth.uid()
  )
);
