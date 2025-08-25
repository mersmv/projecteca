# 📁 Configuración de Storage para ProyecTeca

## 🚨 **Error Actual**
Si ves este error: `❌ Error creando bucket: StorageApiError: new row violates row-level security policy`

**Significa que el bucket 'project-files' no existe en tu proyecto de Supabase.**

---

## ✅ **Solución: Configuración Manual (2 minutos)**

### **Paso 1: Crear Bucket en Dashboard**

1. **Ve a tu Dashboard de Supabase**
   - URL: https://supabase.com/dashboard
   - Selecciona tu proyecto

2. **Ir a Storage**
   - En el menú lateral: **Storage** → **Buckets**

3. **Crear Nuevo Bucket**
   ```
   📝 Configuración del Bucket:
   ├── Name: project-files
   ├── Public: false (❌ NO público)
   ├── File size limit: 50 MB
   └── Allowed MIME types: (dejar en blanco para permitir todos)
   ```

4. **Haz clic en "Create bucket"**

### **Paso 2: Ejecutar Migración de Políticas**

1. **Opción A: SQL Editor en Dashboard**
   - Ve a **SQL Editor** en tu dashboard
   - Copia y pega este código:

```sql
-- Política para ver archivos: Solo archivos de proyectos públicos o propios
CREATE POLICY "Ver archivos de proyectos públicos o propios" ON storage.objects
FOR SELECT USING (
  bucket_id = 'project-files' AND
  EXISTS (
    SELECT 1 FROM projects 
    WHERE projects.id::text = (storage.foldername(name))[2] 
    AND (projects.is_public = true OR projects.user_id = auth.uid())
  )
);

-- Política para subir archivos: Solo a proyectos propios
CREATE POLICY "Subir archivos a proyectos propios" ON storage.objects
FOR INSERT WITH CHECK (
  bucket_id = 'project-files' AND
  EXISTS (
    SELECT 1 FROM projects 
    WHERE projects.id::text = (storage.foldername(name))[2] 
    AND projects.user_id = auth.uid()
  )
);

-- Política para eliminar archivos: Solo archivos de proyectos propios
CREATE POLICY "Eliminar archivos de proyectos propios" ON storage.objects
FOR DELETE USING (
  bucket_id = 'project-files' AND
  EXISTS (
    SELECT 1 FROM projects 
    WHERE projects.id::text = (storage.foldername(name))[2] 
    AND projects.user_id = auth.uid()
  )
);
```

2. **Opción B: Supabase CLI (si lo tienes instalado)**
   ```bash
   supabase db push
   ```

### **Paso 3: Verificar Configuración**

1. **Bucket creado correctamente:**
   - Ve a **Storage** → **Buckets**
   - Debe aparecer "project-files" en la lista

2. **Políticas aplicadas:**
   - Ve a **Storage** → **Policies**
   - Deben aparecer las 3 políticas nuevas

---

## 🧪 **Probar la Funcionalidad**

1. **Recarga tu aplicación web**
2. **Ve a cualquier proyecto tuyo**
3. **Haz clic en "Subir Archivos"**
4. **Selecciona una imagen pequeña (< 5MB)**
5. **Verifica en consola:**
   ```
   ✅ Bucket 'project-files' encontrado
   📤 Subiendo archivo: imagen.jpg
   ✅ Archivo subido
   🎉 Archivo guardado en BD
   ```

---

## 🔧 **Troubleshooting**

### **Error: "Bucket no encontrado"**
- ✅ Verificar que el bucket se llama exactamente `project-files`
- ✅ Verificar que está en el proyecto correcto de Supabase

### **Error: "Permission denied"**
- ✅ Ejecutar las políticas SQL desde el paso 2
- ✅ Verificar que estás logueado en la aplicación

### **Error: "File too large"**
- ✅ Usar archivos < 50MB
- ✅ Verificar el límite en el bucket

---

## 📊 **Estado de las Funcionalidades**

| Funcionalidad | Estado | Descripción |
|---------------|--------|-------------|
| 📁 Crear proyectos | ✅ Funcionando | Base de datos configurada |
| 💬 Comentarios | ✅ Funcionando | Generales e imágenes |
| 📤 Subir archivos | ⚠️ Requiere setup | Después de configurar Storage |
| 🖼️ Ver imágenes | ⚠️ Requiere setup | Después de subir archivos |
| 📄 Ver PDFs | ⚠️ Requiere setup | Después de subir archivos |

---

## 🚀 **Después de la Configuración**

Una vez completados estos pasos, podrás:

- ✅ **Subir imágenes** a tus proyectos
- ✅ **Subir documentos** (PDF, Word, etc.)
- ✅ **Ver archivos** en proyectos públicos
- ✅ **Comentar en imágenes** específicas
- ✅ **Gestionar archivos** por proyecto

**¡Todo el sistema estará completamente funcional!** 🎉 