import { redirect } from "next/navigation"

export default function AdminPage() {
  // Redirigir a la página de gestión
  redirect("/admin/gestion")

  return null
}
