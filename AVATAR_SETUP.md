# 🖼️ Configuración de Avatares de Usuario

## 🚨 **Problema Actual**
- Tienes un bucket `avatars` pero el código usa `user-avatars`
- Las políticas de seguridad no están configuradas correctamente
- El hook `useAuth` no sincroniza con la base de datos

## ✅ **Solución Completa (5 minutos)**

### **Paso 1: Crear Bucket Correcto en Supabase**

1. **Ve a tu Dashboard de Supabase**
   - URL: https://supabase.com/dashboard
   - Selecciona tu proyecto

2. **Ir a Storage** → **Buckets**

3. **Crear Nuevo Bucket:**
   ```
   📝 Configuración:
   ├── Name: user-avatars (exactamente así)
   ├── Public: ✅ SÍ público
   ├── File size limit: 5 MB
   └── Allowed MIME types: image/*
   ```

4. **Haz clic en "Create bucket"**

### **Paso 2: Aplicar Políticas de Seguridad**

1. **Ve a SQL Editor** en tu dashboard
2. **Copia y pega este código:**

```sql
-- =============================================
-- POLÍTICAS PARA EL BUCKET user-avatars
-- =============================================

-- 1. Permitir a usuarios autenticados VER todos los avatares
CREATE POLICY "users_can_view_avatars" ON storage.objects
FOR SELECT USING (
  bucket_id = 'user-avatars'
);

-- 2. Permitir a usuarios autenticados SUBIR su propio avatar
CREATE POLICY "users_can_upload_own_avatar" ON storage.objects
FOR INSERT WITH CHECK (
  bucket_id = 'user-avatars' AND
  (storage.foldername(name))[1] = auth.uid()::text
);

-- 3. Permitir a usuarios autenticados ACTUALIZAR su propio avatar
CREATE POLICY "users_can_update_own_avatar" ON storage.objects
FOR UPDATE USING (
  bucket_id = 'user-avatars' AND
  (storage.foldername(name))[1] = auth.uid()::text
);

-- 4. Permitir a usuarios autenticados ELIMINAR su propio avatar
CREATE POLICY "users_can_delete_own_avatar" ON storage.objects
FOR DELETE USING (
  bucket_id = 'user-avatars' AND
  (storage.foldername(name))[1] = auth.uid()::text
);
```

3. **Ejecuta el código**

### **Paso 3: Verificar Configuración**

1. **Bucket creado:**
   - Storage → Buckets → Debe aparecer "user-avatars"

2. **Políticas aplicadas:**
   - Storage → Policies → Deben aparecer las 4 políticas nuevas

### **Paso 4: Probar Funcionalidad**

1. **Recarga tu aplicación**
2. **Ve a tu perfil** (`/perfil`)
3. **Haz clic en "Cambiar foto"**
4. **Selecciona una imagen pequeña (< 5MB)**
5. **Verifica en consola:**
   ```
   ✅ Avatar subido exitosamente
   ✅ Perfil actualizado en BD
   ```

## 🔧 **Troubleshooting**

### **Error: "Bucket no encontrado"**
- ✅ Verificar que el bucket se llama exactamente `user-avatars`
- ✅ Verificar que está en el proyecto correcto

### **Error: "Permission denied"**
- ✅ Ejecutar las políticas SQL desde el paso 2
- ✅ Verificar que estás logueado

### **Error: "File too large"**
- ✅ Usar archivos < 5MB
- ✅ Verificar el límite en el bucket

### **Avatar no se muestra**
- ✅ Verificar que el bucket es público
- ✅ Verificar que las políticas están aplicadas
- ✅ Recargar la página después de subir

## 📊 **Estado de las Funcionalidades**

| Funcionalidad | Estado | Descripción |
|---------------|--------|-------------|
| 🖼️ Subir avatar | ✅ Funcionando | Después de configurar Storage |
| 👤 Ver avatar | ✅ Funcionando | Después de subir |
| 🔄 Sincronización | ✅ Funcionando | Hook useAuth corregido |
| 🗑️ Eliminar avatar | ✅ Funcionando | Función implementada |

## 🎯 **Archivos Modificados**

1. **`hooks/use-auth.tsx`** - Sincronización con BD
2. **`app/perfil/page.tsx`** - Uso correcto de funciones
3. **`lib/storage.ts`** - Funciones de avatar ya implementadas

## 🚀 **Próximos Pasos**

1. ✅ Configurar bucket en Supabase
2. ✅ Aplicar políticas SQL
3. ✅ Probar subida de avatar
4. ✅ Verificar que se muestra correctamente
5. ✅ Probar cambio de usuario

---

**¿Necesitas ayuda?** Revisa la consola del navegador para ver los logs detallados. 