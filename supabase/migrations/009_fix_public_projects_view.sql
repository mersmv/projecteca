-- =================================================================
-- MIGRACIÓN PARA CORREGIR VISIBILIDAD DE PROYECTOS PÚBLICOS
-- =================================================================

-- La política de perfiles actual es demasiado restrictiva y compleja,
-- lo que impide que usuarios no autenticados puedan ver los perfiles
-- de los autores de proyectos públicos, rompiendo la consulta principal.

-- PASO 1: Eliminar la política de perfiles existente que está causando problemas.
DROP POLICY IF EXISTS "Perfiles visibles para proyectos públicos" ON public.profiles;
DROP POLICY IF EXISTS "Perfiles visibles para usuarios autenticados" ON public.profiles; -- Por si acaso

-- PASO 2: Crear una política simple que permita a CUALQUIERA (autenticado o anónimo)
-- ver todos los perfiles. Esto es seguro porque la información del perfil no es sensible.
CREATE POLICY "Cualquier usuario puede ver todos los perfiles" ON public.profiles
  FOR SELECT
  USING (true);

-- La política de proyectos ya permite ver `is_public = true` a los usuarios anónimos,
-- por lo que no necesita cambios. El problema era el join con `profiles`.
-- Con esta nueva política de perfiles, la consulta debería funcionar como se espera. 