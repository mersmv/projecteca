import { createMiddlewareClient } from "@supabase/auth-helpers-nextjs"
import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

export async function middleware(req: NextRequest) {
  const res = NextResponse.next()

  try {
    const supabase = createMiddlewareClient({ req, res })

    const {
      data: { session },
    } = await supabase.auth.getSession()

    const pathname = req.nextUrl.pathname

    // Rutas que SIEMPRE son públicas (no requieren autenticación)
    const publicRoutes = ["/", "/login", "/register", "/sobre-nosotros", "/proyectos-publicos", "/auth/callback"]

    // Verificar si es una ruta pública (incluyendo rutas dinámicas)
    const isPublicRoute = publicRoutes.some((route) => pathname.startsWith(route))

    // Si es una ruta pública, permitir acceso sin autenticación
    if (isPublicRoute) {
      return res
    }

    // Rutas protegidas que SÍ requieren autenticación
    const protectedRoutes = ["/dashboard", "/proyectos", "/perfil", "/admin"]
    const isProtectedRoute = protectedRoutes.some((route) => pathname.startsWith(route))

    // Si es una ruta protegida y no hay sesión, redirigir al login
    if (isProtectedRoute && !session) {
      const redirectUrl = new URL("/login", req.url)
      return NextResponse.redirect(redirectUrl)
    }

    // Si está en login y ya está autenticado, redirigir al dashboard
    if (pathname === "/login" && session) {
      const redirectUrl = new URL("/dashboard", req.url)
      return NextResponse.redirect(redirectUrl)
    }

    return res
  } catch (error) {
    console.error("Middleware error:", error)
    return res
  }
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
}
