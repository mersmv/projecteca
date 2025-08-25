-- ==========================================
-- MIGRACIÓN: Agregar campo de imagen de portada a proyectos
-- ==========================================

-- Agregar campo cover_image_url a la tabla projects
ALTER TABLE projects 
ADD COLUMN IF NOT EXISTS cover_image_url TEXT;

-- Crear bucket para avatares de usuario si no existe
-- (Esto se debe hacer manualmente en el dashboard de Supabase)
-- Nombre del bucket: user-avatars
-- Política: Solo usuarios autenticados pueden subir su propio avatar

-- Comentario sobre el nuevo campo
COMMENT ON COLUMN projects.cover_image_url IS 'URL de la imagen de portada del proyecto'; 