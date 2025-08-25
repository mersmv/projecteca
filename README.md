# 🎓 Universidad TFG - Manual de Usuario

Sistema de gestión de proyectos de fin de grado con anotaciones colaborativas y gestión de roles.

## 📋 Tabla de Contenidos

- [Requisitos Previos](#-requisitos-previos)
- [Instalación](#-instalación)
- [Configuración de Supabase](#-configuración-de-supabase)
- [Ejecución del Proyecto](#-ejecución-del-proyecto)
- [Estructura del Proyecto](#-estructura-del-proyecto)
- [Funcionalidades](#-funcionalidades)
- [Solución de Problemas](#-solución-de-problemas)

## 🔧 Requisitos Previos

Antes de comenzar, asegúrate de tener instalado:

- **Node.js** (versión 18 o superior) - [Descargar aquí](https://nodejs.org/)
- **pnpm** - Instalar con: `npm install -g pnpm`
- **Git** - [Descargar aquí](https://git-scm.com/)
- Una cuenta en **Supabase** - [Crear cuenta gratis](https://supabase.com)

## 🚀 Instalación

### Paso 1: Clonar el Repositorio
```bash
git clone <url-del-repositorio>
cd universidad-tfg-nuevo
```

### Paso 2: Instalar Dependencias
```bash
pnpm install
```

## 🗄️ Configuración de Supabase

### Paso 1: Crear Proyecto en Supabase

1. Ve a [supabase.com](https://supabase.com)
2. Inicia sesión con tu cuenta
3. Clic en **"New Project"**
4. Configuración del proyecto:
   - **Name**: `universidad-tfg`
   - **Database Password**: Crea una contraseña segura (¡guárdala!)
   - **Region**: Europe West (Ireland)
5. Clic en **"Create new project"**
6. Espera 2-3 minutos mientras se crea el proyecto

### Paso 2: Obtener Credenciales

1. En tu proyecto de Supabase, ve a **Settings** ⚙️
2. Clic en **API** en el menú lateral
3. Copia estos dos valores:
   - **Project URL**: `https://xxxxxxxx.supabase.co`
   - **anon public key**: `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...`

### Paso 3: Crear Archivo de Variables de Entorno

1. En la **raíz del proyecto**, crea un archivo llamado `.env.local`
2. Abre el archivo con un editor de texto
3. Copia y pega este contenido (reemplaza con tus valores):

```env
NEXT_PUBLIC_SUPABASE_URL=https://tu-proyecto-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=tu-clave-anonima-aqui
```

**Ejemplo:**
```env
NEXT_PUBLIC_SUPABASE_URL=https://abcd1234.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSI...
```

### Paso 4: Crear Tablas en la Base de Datos

1. En Supabase, ve a **SQL Editor** 📝
2. Crea una nueva query
3. Copia **todo el contenido** del archivo `supabase/migrations/001_initial_schema.sql`
4. Pega el código en el editor
5. Clic en **"Run"** ▶️
6. Verifica que aparecieron las tablas en **Table Editor**:
   - `profiles`
   - `projects`
   - `project_files`
   - `comments`
   - `project_collaborators`

## ▶️ Ejecución del Proyecto

### 1. Iniciar el Servidor de Desarrollo
```bash
pnpm dev
```

### 2. Abrir en el Navegador
- Ve a: [http://localhost:3000](http://localhost:3000)
- Si el puerto 3000 está ocupado, se usará 3001, 3002, etc.

### 3. Verificar Conexión
✅ **Todo funciona si NO ves estos errores:**
- ❌ `NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY env variables required`
- ❌ `Your project's URL and API key are required`

✅ **Todo funciona si VES:**
- La página de inicio carga correctamente
- Puedes hacer clic en "Iniciar Sesión"
- No hay errores en la consola del navegador

## 📁 Estructura del Proyecto

```
universidad-tfg-nuevo/
├── app/                    # Páginas de la aplicación (Next.js 13+ App Router)
│   ├── dashboard/          # Panel principal
│   ├── login/             # Autenticación
│   ├── proyectos/         # Gestión de proyectos
│   ├── admin/             # Panel de administración
│   └── layout.tsx         # Layout principal
├── components/            # Componentes reutilizables
│   ├── ui/               # Componentes de UI (shadcn/ui)
│   └── *.tsx             # Componentes específicos
├── lib/                  # Utilidades y configuraciones
│   ├── supabase.ts       # Cliente de Supabase
│   ├── auth.ts           # Lógica de autenticación
│   └── *.ts              # Otras utilidades
├── supabase/
│   └── migrations/       # Scripts de base de datos
├── .env.local            # Variables de entorno (CREAR MANUALMENTE)
└── package.json          # Dependencias
```

## ✨ Funcionalidades

### 🔐 **Autenticación**
- Registro de usuarios
- Inicio de sesión
- Gestión de perfiles
- Roles: Estudiante, Profesor, Administrador

### 📚 **Proyectos**
- Crear proyectos de TFG
- Subir archivos PDF
- Proyectos públicos y privados
- Estados: En progreso, Completado

### 💬 **Sistema de Comentarios**
- Comentarios generales
- Anotaciones en PDF
- Anotaciones en imágenes
- Comentarios colaborativos

### 👥 **Gestión de Roles**
- Panel de administración
- Gestión de estudiantes
- Gestión de profesores
- Asignación de roles

### 📄 **Visualización de PDFs**
- Visor de PDF integrado
- Anotaciones interactivas
- Navegación por páginas

## 🛠️ Solución de Problemas

### ❌ Error: "NEXT_PUBLIC_SUPABASE_URL required"

**Causa**: El archivo `.env.local` no existe o está mal configurado.

**Solución**:
1. Verifica que `.env.local` esté en la raíz del proyecto
2. Verifica que contiene las dos variables correctamente
3. Reinicia el servidor: `Ctrl+C` → `pnpm dev`

### ❌ Error: "Failed to parse cookie string"

**Causa**: Problema temporal de cookies, no afecta el funcionamiento.

**Solución**: Ignorar este error, es cosmético.

### ❌ La aplicación carga pero no funciona la autenticación

**Causa**: Las tablas no se crearon en Supabase.

**Solución**:
1. Ve a Supabase → Table Editor
2. Verifica que existen las 5 tablas mencionadas
3. Si no existen, repite el Paso 4 de configuración

### ❌ Error: "Module not found"

**Causa**: Dependencias no instaladas correctamente.

**Solución**:
```bash
rm -rf node_modules
rm pnpm-lock.yaml
pnpm install
```

### ❌ Puerto en uso

**Causa**: El puerto 3000 ya está siendo usado.

**Solución**: Next.js automáticamente usa el siguiente puerto disponible (3001, 3002, etc.)

## 📞 Soporte

Si tienes problemas:

1. **Revisa este manual** paso a paso
2. **Verifica los logs** en la terminal donde corre `pnpm dev`
3. **Inspecciona la consola** del navegador (F12)
4. **Verifica las variables de entorno** con:
   ```bash
   type .env.local  # Windows
   cat .env.local   # Mac/Linux
   ```

## 🎉 ¡Listo!

Tu aplicación debería estar funcionando en `http://localhost:3000`

**Usuarios de prueba:**
- Crea tu primer usuario registrándote

---

*Desarrollado con Next.js 14, Supabase, TypeScript y Tailwind CSS*
