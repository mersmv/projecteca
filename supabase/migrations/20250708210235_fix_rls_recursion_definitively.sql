-- =================================================================
-- MIGRACIÓN PARA CORREGIR LA RECURSIÓN INFINITA EN POLÍTICAS RLS
-- =================================================================

-- PASO 1: Eliminar la política de RLS recursiva que está causando el error.
DROP POLICY IF EXISTS "Permitir ver proyectos públicos, propios o de colaborador" ON projects;

-- PASO 2: Crear una función auxiliar que verifique la membresía de un proyecto.
-- Esta función NO consultará la tabla 'projects', evitando así la recursión.
-- Recibe un ID de proyecto y devuelve 'true' si el usuario actual es propietario o colaborador.
CREATE OR REPLACE FUNCTION is_project_member(p_project_id uuid)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER -- Se ejecuta con los permisos del que la define (admin) para poder leer 'project_collaborators'
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM projects
    WHERE id = p_project_id AND user_id = auth.uid()
  ) OR EXISTS (
    SELECT 1
    FROM project_collaborators
    WHERE project_id = p_project_id AND user_id = auth.uid() AND status = 'accepted'
  );
$$;

-- PASO 3: Crear la nueva política de LECTURA (SELECT) que utiliza la función auxiliar.
-- Esta política permite ver un proyecto si:
-- 1. El proyecto es público.
-- 2. La función is_project_member() devuelve 'true' para el proyecto actual.
CREATE POLICY "Permitir lectura de proyectos públicos o a miembros" ON projects
FOR SELECT USING (
  is_public = true OR is_project_member(id) = true
);
