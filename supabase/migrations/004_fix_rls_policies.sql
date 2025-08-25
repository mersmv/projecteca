-- ==========================================
-- MIGRACIÓN PARA CORREGIR POLÍTICAS RLS
-- ==========================================

-- Eliminar políticas problemáticas
DROP POLICY IF EXISTS "Los usuarios pueden ver todos los perfiles" ON profiles;
DROP POLICY IF EXISTS "Todos pueden ver proyectos públicos" ON projects;
DROP POLICY IF EXISTS "Ver archivos de proyectos públicos o propios" ON project_files;
DROP POLICY IF EXISTS "Ver comentarios de proyectos públicos o propios" ON comments;
DROP POLICY IF EXISTS "Ver colaboradores de proyectos propios o donde colaboro" ON project_collaborators;

-- POLÍTICAS MEJORADAS PARA PROFILES
CREATE POLICY "Perfiles visibles para usuarios autenticados" ON profiles
  FOR SELECT USING (auth.uid() IS NOT NULL);

-- POLÍTICAS MEJORADAS PARA PROJECTS
CREATE POLICY "Ver proyectos públicos y propios" ON projects
  FOR SELECT USING (
    is_public = true OR 
    auth.uid() = user_id OR
    EXISTS (
      SELECT 1 FROM project_collaborators 
      WHERE project_collaborators.project_id = projects.id 
      AND project_collaborators.user_id = auth.uid()
      AND project_collaborators.status = 'accepted'
    )
  );

-- POLÍTICAS MEJORADAS PARA PROJECT_FILES
CREATE POLICY "Ver archivos de proyectos accesibles" ON project_files
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM projects 
      WHERE projects.id = project_files.project_id 
      AND (
        projects.is_public = true OR 
        projects.user_id = auth.uid() OR
        EXISTS (
          SELECT 1 FROM project_collaborators 
          WHERE project_collaborators.project_id = projects.id 
          AND project_collaborators.user_id = auth.uid()
          AND project_collaborators.status = 'accepted'
        )
      )
    )
  );

-- POLÍTICAS MEJORADAS PARA COMMENTS
CREATE POLICY "Ver comentarios de proyectos accesibles" ON comments
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM projects 
      WHERE projects.id = comments.project_id 
      AND (
        projects.is_public = true OR 
        projects.user_id = auth.uid() OR
        EXISTS (
          SELECT 1 FROM project_collaborators 
          WHERE project_collaborators.project_id = projects.id 
          AND project_collaborators.user_id = auth.uid()
          AND project_collaborators.status = 'accepted'
        )
      )
    )
  );

-- POLÍTICAS MEJORADAS PARA PROJECT_COLLABORATORS
CREATE POLICY "Ver colaboradores de proyectos accesibles" ON project_collaborators
  FOR SELECT USING (
    auth.uid() = user_id OR
    EXISTS (
      SELECT 1 FROM projects 
      WHERE projects.id = project_collaborators.project_id 
      AND (
        projects.user_id = auth.uid() OR
        projects.is_public = true OR
        EXISTS (
          SELECT 1 FROM project_collaborators pc2
          WHERE pc2.project_id = projects.id 
          AND pc2.user_id = auth.uid()
          AND pc2.status = 'accepted'
        )
      )
    )
  );

-- POLÍTICAS ADICIONALES PARA MEJORAR INSERCIÓN DE COMENTARIOS
DROP POLICY IF EXISTS "Los usuarios pueden crear comentarios en proyectos públicos" ON comments;

CREATE POLICY "Crear comentarios en proyectos accesibles" ON comments
  FOR INSERT WITH CHECK (
    auth.uid() = user_id AND
    EXISTS (
      SELECT 1 FROM projects 
      WHERE projects.id = comments.project_id 
      AND (
        projects.is_public = true OR 
        projects.user_id = auth.uid() OR
        EXISTS (
          SELECT 1 FROM project_collaborators 
          WHERE project_collaborators.project_id = projects.id 
          AND project_collaborators.user_id = auth.uid()
          AND project_collaborators.status = 'accepted'
        )
      )
    )
  );

-- FUNCIÓN PARA PERMITIR ACCESO A USUARIOS ANÓNIMOS A PROYECTOS PÚBLICOS
-- (Solo para consultas de solo lectura)
CREATE OR REPLACE FUNCTION auth.uid_or_public() RETURNS uuid AS $$
BEGIN
  RETURN COALESCE(auth.uid(), '00000000-0000-0000-0000-000000000000'::uuid);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ACTUALIZAR POLÍTICA DE PROYECTOS PARA PERMITIR ACCESO ANÓNIMO A PROYECTOS PÚBLICOS
DROP POLICY IF EXISTS "Ver proyectos públicos y propios" ON projects;

CREATE POLICY "Ver proyectos públicos y propios" ON projects
  FOR SELECT USING (
    is_public = true OR 
    (auth.uid() IS NOT NULL AND auth.uid() = user_id) OR
    (auth.uid() IS NOT NULL AND EXISTS (
      SELECT 1 FROM project_collaborators 
      WHERE project_collaborators.project_id = projects.id 
      AND project_collaborators.user_id = auth.uid()
      AND project_collaborators.status = 'accepted'
    ))
  );

-- ACTUALIZAR POLÍTICA DE ARCHIVOS PARA PERMITIR ACCESO ANÓNIMO A ARCHIVOS DE PROYECTOS PÚBLICOS
DROP POLICY IF EXISTS "Ver archivos de proyectos accesibles" ON project_files;

CREATE POLICY "Ver archivos de proyectos accesibles" ON project_files
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM projects 
      WHERE projects.id = project_files.project_id 
      AND (
        projects.is_public = true OR 
        (auth.uid() IS NOT NULL AND projects.user_id = auth.uid()) OR
        (auth.uid() IS NOT NULL AND EXISTS (
          SELECT 1 FROM project_collaborators 
          WHERE project_collaborators.project_id = projects.id 
          AND project_collaborators.user_id = auth.uid()
          AND project_collaborators.status = 'accepted'
        ))
      )
    )
  );

-- ACTUALIZAR POLÍTICA DE COMENTARIOS PARA PERMITIR ACCESO ANÓNIMO A COMENTARIOS DE PROYECTOS PÚBLICOS
DROP POLICY IF EXISTS "Ver comentarios de proyectos accesibles" ON comments;

CREATE POLICY "Ver comentarios de proyectos accesibles" ON comments
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM projects 
      WHERE projects.id = comments.project_id 
      AND (
        projects.is_public = true OR 
        (auth.uid() IS NOT NULL AND projects.user_id = auth.uid()) OR
        (auth.uid() IS NOT NULL AND EXISTS (
          SELECT 1 FROM project_collaborators 
          WHERE project_collaborators.project_id = projects.id 
          AND project_collaborators.user_id = auth.uid()
          AND project_collaborators.status = 'accepted'
        ))
      )
    )
  );

-- ACTUALIZAR POLÍTICA DE PERFILES PARA PERMITIR ACCESO ANÓNIMO A PERFILES DE PROYECTOS PÚBLICOS
DROP POLICY IF EXISTS "Perfiles visibles para usuarios autenticados" ON profiles;

CREATE POLICY "Perfiles visibles para proyectos públicos" ON profiles
  FOR SELECT USING (
    -- Siempre visible para usuarios autenticados
    auth.uid() IS NOT NULL OR
    -- Visible para usuarios anónimos si el perfil es autor de un proyecto público
    EXISTS (
      SELECT 1 FROM projects 
      WHERE projects.user_id = profiles.id 
      AND projects.is_public = true
    ) OR
    -- Visible para usuarios anónimos si el perfil ha comentado en un proyecto público
    EXISTS (
      SELECT 1 FROM comments c
      JOIN projects p ON c.project_id = p.id
      WHERE c.user_id = profiles.id 
      AND p.is_public = true
    )
  ); 