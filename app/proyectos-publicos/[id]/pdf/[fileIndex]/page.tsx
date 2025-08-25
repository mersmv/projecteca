"use client"

import Link from "next/link"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import PdfViewer from "../pdf-viewer"

export default function PdfViewerPage({ params }: { params: { id: string; fileIndex: string } }) {
  // En una aplicación real, aquí cargarías los datos del archivo específico
  const pdfUrl = "/placeholder.pdf" // URL del PDF

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header público */}
      <header className="bg-white border-b sticky top-0 z-10">
        <div className="container flex h-16 items-center justify-between">
          <div className="flex items-center gap-2">
            <Image src="/placeholder.svg?height=40&width=40" alt="Logo" width={40} height={40} className="rounded-md" />
            <span className="text-xl font-bold">UniProjects</span>
          </div>
          <nav className="flex items-center gap-6">
            <Link href="/" className="text-sm font-medium hover:underline">
              Inicio
            </Link>
            <Link href="/proyectos-publicos" className="text-sm font-medium hover:underline">
              Proyectos
            </Link>
            <div className="flex gap-2">
              <Button variant="outline" asChild>
                <Link href="/login">Iniciar Sesión</Link>
              </Button>
              <Button asChild>
                <Link href="/registro">Registrarse</Link>
              </Button>
            </div>
          </nav>
        </div>
      </header>

      <main className="container py-8">
        <div className="mb-4">
          <Link href={`/proyectos-publicos/${params.id}`} className="text-sm text-blue-600 hover:underline">
            ← Volver al proyecto
          </Link>
        </div>

        <div className="mb-6">
          <h1 className="text-2xl font-bold mb-2">Wireframes.pdf</h1>
          <p className="text-gray-600">
            Haz clic en cualquier parte del PDF para ver comentarios.
            <Link href="/login" className="text-blue-600 hover:underline ml-1">
              Inicia sesión
            </Link>{" "}
            para añadir tus propios comentarios.
          </p>
        </div>

        <PdfViewer url={pdfUrl} isPublic={true} />
      </main>
    </div>
  )
}
