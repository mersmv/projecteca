"use client"

import Link from "next/link"
import PublicHeader from "@/components/public-header"
import PdfViewer from "../pdf-viewer"

type PdfViewerPageProps = {
  params: { id: string; fileIndex: string }
  searchParams?: { fileUrl?: string; fileName?: string }
}

export default function PdfViewerPage({ params, searchParams }: PdfViewerPageProps) {
  const pdfUrl = searchParams?.fileUrl
  const fileName = searchParams?.fileName || `Archivo ${Number(params.fileIndex) + 1}`

  if (!pdfUrl) {
    return (
      <div className="min-h-screen bg-gray-50">
        <PublicHeader />
        <main className="container py-16 text-center space-y-4">
          <h1 className="text-2xl font-semibold">Archivo no disponible</h1>
          <p className="text-gray-600">No pudimos encontrar la información del archivo solicitado.</p>
          <Link
            href={`/proyectos-publicos/${params.id}`}
            className="text-blue-600 hover:text-blue-700"
          >
            Volver al proyecto
          </Link>
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <PublicHeader />

      <main className="container py-8">
        <div className="mb-4">
          <Link href={`/proyectos-publicos/${params.id}`} className="text-sm text-blue-600 hover:underline">
            ← Volver al proyecto
          </Link>
        </div>

        <div className="mb-6">
          <h1 className="text-2xl font-bold mb-2">{fileName}</h1>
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
