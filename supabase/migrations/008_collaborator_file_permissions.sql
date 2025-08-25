-- supabase/migrations/008_collaborator_file_permissions.sql

-- Esta migración soluciona un problema de permisos donde los colaboradores
-- no podían subir, ver o eliminar archivos en proyectos colaborativos.
-- Se actualizarán tanto las políticas de RLS de la tabla `project_files`
-- como las políticas del bucket de Storage `project-files`.

-- =================================================================
-- 1. Políticas de la tabla `project_files` (Base de Datos)
-- =================================================================

-- Política para VER archivos
DROP POLICY IF EXISTS "project_owner_can_view_files" ON public.project_files;
DROP POLICY IF EXISTS "project_members_can_view_files" ON public.project_files;

CREATE POLICY "project_members_can_view_files" ON public.project_files
FOR SELECT USING (
  -- El usuario es el dueño del proyecto
  (SELECT user_id FROM public.projects WHERE id = project_id) = auth.uid()
  OR
  -- O el usuario es un colaborador aceptado
  EXISTS (
    SELECT 1
    FROM public.project_collaborators pc
    WHERE pc.project_id = project_files.project_id
      AND pc.user_id = auth.uid()
      AND pc.status = 'accepted'
  )
);

-- Política para INSERTAR archivos
DROP POLICY IF EXISTS "project_owner_can_insert_files" ON public.project_files;
DROP POLICY IF EXISTS "project_members_can_insert_files" ON public.project_files;

CREATE POLICY "project_members_can_insert_files" ON public.project_files
FOR INSERT WITH CHECK (
  (SELECT user_id FROM public.projects WHERE id = project_id) = auth.uid()
  OR
  EXISTS (
    SELECT 1
    FROM public.project_collaborators pc
    WHERE pc.project_id = project_files.project_id
      AND pc.user_id = auth.uid()
      AND pc.status = 'accepted'
  )
);

-- Política para ELIMINAR archivos
DROP POLICY IF EXISTS "project_owner_can_delete_files" ON public.project_files;
DROP POLICY IF EXISTS "project_members_can_delete_files" ON public.project_files;

CREATE POLICY "project_members_can_delete_files" ON public.project_files
FOR DELETE USING (
  (SELECT user_id FROM public.projects WHERE id = project_id) = auth.uid()
  OR
  EXISTS (
    SELECT 1
    FROM public.project_collaborators pc
    WHERE pc.project_id = project_files.project_id
      AND pc.user_id = auth.uid()
      AND pc.status = 'accepted'
  )
);


-- =================================================================
-- 2. Políticas del bucket `project-files` (Storage)
-- =================================================================
-- La lógica para extraer el project_id del path es: (string_to_array(name, '/'))[1]::uuid

-- Política para VER archivos en Storage
DROP POLICY IF EXISTS "project_files_owner_access" ON storage.objects;
DROP POLICY IF EXISTS "project_files_members_access" ON storage.objects;

CREATE POLICY "project_files_members_access" ON storage.objects FOR SELECT USING (
    bucket_id = 'project-files' AND (
        ( -- User is the project owner
            (SELECT user_id FROM public.projects WHERE id = (string_to_array(name, '/'))[1]::uuid) = auth.uid()
        ) OR ( -- User is an accepted collaborator
            EXISTS (
                SELECT 1 FROM public.project_collaborators pc
                WHERE pc.project_id = (string_to_array(name, '/'))[1]::uuid
                AND pc.user_id = auth.uid()
                AND pc.status = 'accepted'
            )
        )
    )
);

-- Política para INSERTAR archivos en Storage
DROP POLICY IF EXISTS "project_files_owner_insert" ON storage.objects;
DROP POLICY IF EXISTS "project_files_members_insert" ON storage.objects;

CREATE POLICY "project_files_members_insert" ON storage.objects FOR INSERT WITH CHECK (
    bucket_id = 'project-files' AND (
        (
            (SELECT user_id FROM public.projects WHERE id = (string_to_array(name, '/'))[1]::uuid) = auth.uid()
        ) OR (
            EXISTS (
                SELECT 1 FROM public.project_collaborators pc
                WHERE pc.project_id = (string_to_array(name, '/'))[1]::uuid
                AND pc.user_id = auth.uid()
                AND pc.status = 'accepted'
            )
        )
    )
);

-- Política para ACTUALIZAR archivos en Storage
DROP POLICY IF EXISTS "project_files_owner_update" ON storage.objects;
DROP POLICY IF EXISTS "project_files_members_update" ON storage.objects;

CREATE POLICY "project_files_members_update" ON storage.objects FOR UPDATE USING (
    bucket_id = 'project-files' AND (
        (
            (SELECT user_id FROM public.projects WHERE id = (string_to_array(name, '/'))[1]::uuid) = auth.uid()
        ) OR (
            EXISTS (
                SELECT 1 FROM public.project_collaborators pc
                WHERE pc.project_id = (string_to_array(name, '/'))[1]::uuid
                AND pc.user_id = auth.uid()
                AND pc.status = 'accepted'
            )
        )
    )
);

-- Política para ELIMINAR archivos en Storage
DROP POLICY IF EXISTS "project_files_owner_delete" ON storage.objects;
DROP POLICY IF EXISTS "project_files_members_delete" ON storage.objects;

CREATE POLICY "project_files_members_delete" ON storage.objects FOR DELETE USING (
    bucket_id = 'project-files' AND (
        (
            (SELECT user_id FROM public.projects WHERE id = (string_to_array(name, '/'))[1]::uuid) = auth.uid()
        ) OR (
            EXISTS (
                SELECT 1 FROM public.project_collaborators pc
                WHERE pc.project_id = (string_to_array(name, '/'))[1]::uuid
                AND pc.user_id = auth.uid()
                AND pc.status = 'accepted'
            )
        )
    )
); 