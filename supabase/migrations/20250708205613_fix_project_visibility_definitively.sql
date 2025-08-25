-- =================================================================
-- MIGRACIÓN DEFINITIVA PARA CORREGIR LA VISIBILIDAD DE PROYECTOS
-- =================================================================

-- PASO 1: Eliminar TODAS las políticas de LECTURA (SELECT) en la tabla `projects`
-- para asegurar un estado limpio y evitar conflictos.
DROP POLICY IF EXISTS "Permitir lectura pública de proyectos" ON projects;
DROP POLICY IF EXISTS "Permitir a usuarios autenticados ver sus proyectos" ON projects;
DROP POLICY IF EXISTS "Ver proyectos públicos y propios" ON projects;
DROP POLICY IF EXISTS "Permitir visualización de proyectos públicos o propios/colaborativos" ON projects;
DROP POLICY IF EXISTS "Permitir a usuarios autenticados ver sus proyectos y los completados" ON projects;


-- PASO 2: Crear la ÚNICA política de LECTURA correcta.
-- Esta política unificada permite a un usuario ver un proyecto si:
-- 1. El proyecto está marcado como público (`is_public = true`).
-- 2. El usuario es el dueño del proyecto (`auth.uid() = user_id`).
-- 3. El usuario es un colaborador aceptado en ese proyecto.
CREATE POLICY "Permitir ver proyectos públicos, propios o de colaborador" ON projects
FOR SELECT USING (
  is_public = true OR
  auth.uid() = user_id OR
  EXISTS (
    SELECT 1
    FROM project_collaborators pc
    WHERE pc.project_id = projects.id
      AND pc.user_id = auth.uid()
      AND pc.status = 'accepted'
  )
);
