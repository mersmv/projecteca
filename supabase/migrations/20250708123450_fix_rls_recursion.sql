-- =================================================================
-- MIGRACIÓN PARA CORREGIR LA VISIBILIDAD DE PROYECTOS
-- =================================================================

-- La política anterior tenía una lógica defectuosa que causaba recursión infinita
-- y exponía todos los proyectos completados a usuarios no autenticados.

-- Este script reemplaza la política incorrecta por dos políticas separadas y seguras:
-- 1. Una para la visibilidad pública general (solo `is_public = true`).
-- 2. Una para usuarios autenticados, que sí pueden ver proyectos completados,
--    además de los suyos y en los que colaboran.

-- PASO 1: Eliminar la política anterior para evitar conflictos.
DROP POLICY IF EXISTS "Ver proyectos públicos y propios" ON projects;
DROP POLICY IF EXISTS "Ver proyectos públicos, completados y propios" ON projects;
DROP POLICY IF EXISTS "Permitir lectura pública de proyectos marcados como públicos" ON projects;
DROP POLICY IF EXISTS "Permitir a usuarios autenticados ver sus proyectos y los completados" ON projects;


-- PASO 2: Crear política específica para LECTURA PÚBLICA.
-- Cualquiera (autenticado o no) puede ver un proyecto si está marcado como público.
CREATE POLICY "Permitir lectura pública de proyectos marcados como públicos" ON projects
  FOR SELECT USING (is_public = true);

-- PASO 3: Crear política para USUARIOS AUTENTICADOS.
-- Un usuario logueado puede ver sus proyectos, aquellos en los que colabora,
-- y todos los que estén completados.
CREATE POLICY "Permitir a usuarios autenticados ver sus proyectos y los completados" ON projects
  FOR SELECT USING (
    auth.role() = 'authenticated' AND (
      -- Es su propio proyecto
      auth.uid() = user_id OR
      -- Es un colaborador aceptado
      EXISTS (
        SELECT 1 FROM project_collaborators
        WHERE project_collaborators.project_id = projects.id
        AND project_collaborators.user_id = auth.uid()
        AND project_collaborators.status = 'accepted'
      ) OR
      -- O el proyecto está completado
      status = 'completed'
    )
  );

-- Con esta corrección, se soluciona la recursión y se asegura que solo
-- los usuarios autenticados puedan ver los proyectos completados que no son explícitamente públicos.
