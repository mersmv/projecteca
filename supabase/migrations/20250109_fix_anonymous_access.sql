-- =================================================================
-- MIGRACIÓN PARA CORREGIR EL ACCESO ANÓNIMO A PROYECTOS PÚBLICOS
-- =================================================================

-- PASO 1: Eliminar políticas conflictivas para tener un estado limpio
DROP POLICY IF EXISTS "Permitir lectura de proyectos públicos o a miembros" ON projects;
DROP POLICY IF EXISTS "Permitir ver proyectos públicos, propios o de colaborador" ON projects;
DROP POLICY IF EXISTS "Permitir lectura pública de proyectos marcados como públicos" ON projects;
DROP POLICY IF EXISTS "Permitir a usuarios autenticados ver sus proyectos y los completados" ON projects;

-- PASO 2: Crear política específica para ACCESO ANÓNIMO a proyectos públicos
-- Esta política permite a CUALQUIER USUARIO (incluidos anónimos) ver proyectos públicos
CREATE POLICY "Permitir acceso anónimo a proyectos públicos" ON projects
FOR SELECT USING (is_public = true);

-- PASO 3: Crear política para USUARIOS AUTENTICADOS
-- Permite a usuarios logueados ver sus proyectos y colaboraciones
CREATE POLICY "Permitir a usuarios autenticados ver sus proyectos y colaboraciones" ON projects
FOR SELECT USING (
  auth.uid() IS NOT NULL AND (
    -- Es el propietario del proyecto
    auth.uid() = user_id OR
    -- Es un colaborador aceptado
    EXISTS (
      SELECT 1 FROM project_collaborators pc
      WHERE pc.project_id = projects.id
        AND pc.user_id = auth.uid()
        AND pc.status = 'accepted'
    )
  )
);

-- PASO 4: Verificar que RLS está habilitado
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;

-- PASO 5: Crear política similar para archivos de proyectos públicos
DROP POLICY IF EXISTS "Ver archivos de proyectos accesibles" ON project_files;

CREATE POLICY "Permitir acceso anónimo a archivos de proyectos públicos" ON project_files
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM projects 
    WHERE projects.id = project_files.project_id 
    AND projects.is_public = true
  )
);

CREATE POLICY "Permitir a usuarios autenticados ver archivos de sus proyectos" ON project_files
FOR SELECT USING (
  auth.uid() IS NOT NULL AND (
    EXISTS (
      SELECT 1 FROM projects 
      WHERE projects.id = project_files.project_id 
      AND projects.user_id = auth.uid()
    ) OR
    EXISTS (
      SELECT 1 FROM projects p
      JOIN project_collaborators pc ON p.id = pc.project_id
      WHERE p.id = project_files.project_id
        AND pc.user_id = auth.uid()
        AND pc.status = 'accepted'
    )
  )
);

-- PASO 6: Política para comentarios
DROP POLICY IF EXISTS "Ver comentarios de proyectos accesibles" ON comments;

CREATE POLICY "Permitir acceso anónimo a comentarios de proyectos públicos" ON comments
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM projects 
    WHERE projects.id = comments.project_id 
    AND projects.is_public = true
  )
);

CREATE POLICY "Permitir a usuarios autenticados ver comentarios de sus proyectos" ON comments
FOR SELECT USING (
  auth.uid() IS NOT NULL AND (
    EXISTS (
      SELECT 1 FROM projects 
      WHERE projects.id = comments.project_id 
      AND projects.user_id = auth.uid()
    ) OR
    EXISTS (
      SELECT 1 FROM projects p
      JOIN project_collaborators pc ON p.id = pc.project_id
      WHERE p.id = comments.project_id
        AND pc.user_id = auth.uid()
        AND pc.status = 'accepted'
    )
  )
);

