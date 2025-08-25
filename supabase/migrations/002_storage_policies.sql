-- =============================================
-- Políticas para el Bucket: `project-files`
-- =============================================

-- 1. Hacer el bucket público (si ya existe)
-- Esto permite acceso URL directo pero RLS sigue aplicando para listar/subir
UPDATE storage.buckets SET public = true WHERE id = 'project-files';

-- 2. Permitir a todos los usuarios autenticados VER la lista de buckets
CREATE POLICY "authenticated_select_buckets" 
ON storage.buckets FOR SELECT 
TO authenticated 
USING (true);

-- =============================================
-- Políticas para los Objetos (Archivos) dentro de `project-files`
-- =============================================

-- 3. Política para VER archivos
-- Permite ver archivos si el proyecto es público O si el usuario es el dueño.
CREATE POLICY "project_files_select_policy"
ON storage.objects FOR SELECT
USING (
  bucket_id = 'project-files' AND
  (
    -- El proyecto asociado es público
    (storage.foldername(name))[1]::uuid IN (
      SELECT id FROM projects WHERE is_public = true
    ) 
    OR
    -- El usuario es el dueño del proyecto
    (storage.foldername(name))[1]::uuid IN (
      SELECT id FROM projects WHERE user_id = auth.uid()
    )
  )
);

-- 4. Política para SUBIR archivos
-- Permite subir si el usuario es el dueño del proyecto al que pertenece el archivo.
-- La ruta del archivo debe ser `projectId/fileName`.
CREATE POLICY "project_files_insert_policy"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'project-files' AND
  (storage.foldername(name))[1]::uuid IN (
    SELECT id FROM projects WHERE user_id = auth.uid()
  )
);

-- 5. Política para ACTUALIZAR archivos
-- Permite actualizar si el usuario es el dueño del proyecto.
CREATE POLICY "project_files_update_policy"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'project-files' AND
  (storage.foldername(name))[1]::uuid IN (
    SELECT id FROM projects WHERE user_id = auth.uid()
  )
);

-- 6. Política para ELIMINAR archivos
-- Permite eliminar si el usuario es el dueño del proyecto.
CREATE POLICY "project_files_delete_policy"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'project-files' AND
  (storage.foldername(name))[1]::uuid IN (
    SELECT id FROM projects WHERE user_id = auth.uid()
  )
); 