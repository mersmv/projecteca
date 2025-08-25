"use client"

import type React from "react"

import { useState, useRef } from "react"
import { Document, Page, pdfjs } from "react-pdf"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Loader2 } from "lucide-react"
import Link from "next/link"

// Configurar el worker de PDF.js
pdfjs.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.js`

interface PdfComment {
  id: number
  pageNumber: number
  x: number
  y: number
  text: string
  author: {
    name: string
    avatar: string
    role: string
  }
  date: string
}

interface PdfViewerProps {
  url: string
  isPublic?: boolean
  initialComments?: PdfComment[]
}

export default function PdfViewer({ url, isPublic = false, initialComments = [] }: PdfViewerProps) {
  const [numPages, setNumPages] = useState<number | null>(null)
  const [pageNumber, setPageNumber] = useState(1)
  const [scale, setScale] = useState(1.0)
  const [loading, setLoading] = useState(true)
  const [showLoginPrompt, setShowLoginPrompt] = useState(false)
  const documentRef = useRef<HTMLDivElement>(null)

  // Comentarios de ejemplo para la vista pública
  const publicComments: PdfComment[] = [
    {
      id: 1,
      pageNumber: 1,
      x: 30,
      y: 25,
      text: "Excelente estructura del wireframe principal",
      author: {
        name: "Dr. Juan Pérez",
        avatar: "/placeholder.svg?height=40&width=40",
        role: "Profesor",
      },
      date: "15/03/2023",
    },
    {
      id: 2,
      pageNumber: 1,
      x: 70,
      y: 60,
      text: "La navegación está muy bien pensada",
      author: {
        name: "Ana García",
        avatar: "/placeholder.svg?height=40&width=40",
        role: "Estudiante",
      },
      date: "16/03/2023",
    },
    {
      id: 3,
      pageNumber: 2,
      x: 45,
      y: 40,
      text: "Me gusta la jerarquía visual de esta pantalla",
      author: {
        name: "María López",
        avatar: "/placeholder.svg?height=40&width=40",
        role: "Profesora",
      },
      date: "18/03/2023",
    },
  ]

  const comments = isPublic ? publicComments : initialComments

  function onDocumentLoadSuccess({ numPages }: { numPages: number }) {
    setNumPages(numPages)
    setLoading(false)
  }

  const handlePageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isPublic) {
      setShowLoginPrompt(true)
      return
    }
    // Lógica para usuarios logueados
  }

  const filteredComments = comments.filter((comment) => comment.pageNumber === pageNumber)

  return (
    <div className="flex flex-col">
      <div className="flex justify-between items-center mb-4">
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPageNumber((prev) => Math.max(prev - 1, 1))}
            disabled={pageNumber <= 1}
          >
            Anterior
          </Button>
          <div className="flex items-center gap-2">
            <Input
              type="number"
              min={1}
              max={numPages || 1}
              value={pageNumber}
              onChange={(e) =>
                setPageNumber(Math.min(Math.max(1, Number.parseInt(e.target.value) || 1), numPages || 1))
              }
              className="w-16 text-center"
            />
            <span>
              de {numPages || "-"} {numPages === 1 ? "página" : "páginas"}
            </span>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPageNumber((prev) => Math.min(prev + 1, numPages || 1))}
            disabled={pageNumber >= (numPages || 1)}
          >
            Siguiente
          </Button>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setScale((prev) => Math.max(prev - 0.1, 0.5))}>
            -
          </Button>
          <span className="text-sm">{Math.round(scale * 100)}%</span>
          <Button variant="outline" size="sm" onClick={() => setScale((prev) => Math.min(prev + 0.1, 2.0))}>
            +
          </Button>
        </div>
      </div>

      <div className="border rounded-lg overflow-auto bg-gray-100 p-4 flex justify-center">
        {loading && (
          <div className="flex items-center justify-center h-[600px] w-full">
            <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
          </div>
        )}
        <div ref={documentRef} className="relative">
          <Document file={url} onLoadSuccess={onDocumentLoadSuccess} loading={null}>
            <div onClick={handlePageClick} className="relative cursor-pointer">
              <Page
                pageNumber={pageNumber}
                scale={scale}
                renderTextLayer={false}
                renderAnnotationLayer={false}
                className="shadow-lg"
              />

              {/* Comentarios en la página actual */}
              {filteredComments.map((comment) => (
                <Popover key={comment.id}>
                  <PopoverTrigger asChild>
                    <button
                      className="absolute w-6 h-6 rounded-full bg-blue-500 text-white flex items-center justify-center text-xs hover:bg-blue-600 transition-colors"
                      style={{
                        left: `${comment.x}%`,
                        top: `${comment.y}%`,
                        transform: "translate(-50%, -50%)",
                      }}
                    >
                      {comment.id}
                    </button>
                  </PopoverTrigger>
                  <PopoverContent className="w-80">
                    <div className="space-y-2">
                      <div className="flex items-start gap-2">
                        <Avatar className="h-8 w-8">
                          <AvatarImage src={comment.author.avatar || "/placeholder.svg"} alt={comment.author.name} />
                          <AvatarFallback>{comment.author.name.charAt(0)}</AvatarFallback>
                        </Avatar>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-sm">{comment.author.name}</span>
                            <span className="text-xs px-1.5 py-0.5 rounded-full bg-gray-100">
                              {comment.author.role}
                            </span>
                          </div>
                          <p className="text-xs text-gray-500">{comment.date}</p>
                        </div>
                      </div>
                      <p className="text-sm">{comment.text}</p>
                    </div>
                  </PopoverContent>
                </Popover>
              ))}
            </div>
          </Document>
        </div>
      </div>

      {isPublic && (
        <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <h3 className="font-medium mb-2 text-blue-800">💡 Comentarios interactivos en PDF</h3>
          <p className="text-sm text-blue-700">
            Este PDF tiene comentarios específicos en diferentes páginas. Haz clic en los números azules para verlos.
            <Link href="/login" className="underline ml-1">
              Inicia sesión
            </Link>{" "}
            para añadir tus propios comentarios.
          </p>
        </div>
      )}

      <div className="mt-4 border rounded-lg p-4">
        <h3 className="font-medium mb-2">Comentarios en esta página ({filteredComments.length})</h3>
        {filteredComments.length > 0 ? (
          <div className="space-y-4">
            {filteredComments.map((comment) => (
              <div key={comment.id} className="flex items-start gap-3 pb-3 border-b last:border-0">
                <Avatar className="h-8 w-8">
                  <AvatarImage src={comment.author.avatar || "/placeholder.svg"} alt={comment.author.name} />
                  <AvatarFallback>{comment.author.name.charAt(0)}</AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-sm">{comment.author.name}</span>
                    <span className="text-xs px-1.5 py-0.5 rounded-full bg-gray-100">{comment.author.role}</span>
                  </div>
                  <p className="text-xs text-gray-500 mb-1">{comment.date}</p>
                  <p className="text-sm">{comment.text}</p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-gray-500">
            No hay comentarios en esta página.
            {isPublic && (
              <>
                {" "}
                <Link href="/login" className="text-blue-600 hover:underline">
                  Inicia sesión
                </Link>{" "}
                para añadir comentarios.
              </>
            )}
          </p>
        )}
      </div>

      {/* Dialog para prompt de login */}
      <Dialog open={showLoginPrompt} onOpenChange={setShowLoginPrompt}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Inicia sesión para comentar</DialogTitle>
            <DialogDescription>
              Para añadir comentarios en el PDF necesitas tener una cuenta en UniProjects.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex gap-2">
            <Button variant="outline" asChild>
              <Link href="/registro">Crear cuenta</Link>
            </Button>
            <Button asChild>
              <Link href="/login">Iniciar sesión</Link>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
