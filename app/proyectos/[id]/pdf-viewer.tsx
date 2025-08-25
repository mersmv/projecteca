"use client"

import type React from "react"

import { useState, useRef, useCallback } from "react"
import { Document, Page, pdfjs } from "react-pdf"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Loader2, MessageCircle, Highlighter, Quote, Trash2 } from "lucide-react"

// Configurar PDF.js worker
pdfjs.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.js`

interface PdfAnnotation {
  id: string
  pageNumber: number
  type: "point" | "highlight" | "text"
  x?: number
  y?: number
  width?: number
  height?: number
  selectedText?: string
  comment: string
  author: {
    name: string
    avatar: string
    role: string
  }
  date: string
  replies?: PdfAnnotation[]
}

interface PdfViewerProps {
  url: string
  projectId: string
  canComment?: boolean
}

export default function PdfViewer({ url, projectId, canComment = true }: PdfViewerProps) {
  const [numPages, setNumPages] = useState<number | null>(null)
  const [pageNumber, setPageNumber] = useState(1)
  const [scale, setScale] = useState(1.0)
  const [loading, setLoading] = useState(true)
  const [annotations, setAnnotations] = useState<PdfAnnotation[]>([
    {
      id: "1",
      pageNumber: 1,
      type: "point",
      x: 30,
      y: 25,
      comment: "Esta metodología necesita más referencias bibliográficas",
      author: {
        name: "Dr. Juan Pérez",
        avatar: "/placeholder.svg?height=40&width=40",
        role: "Profesor",
      },
      date: "15/03/2023",
    },
    {
      id: "2",
      pageNumber: 1,
      type: "highlight",
      x: 20,
      y: 40,
      width: 60,
      height: 8,
      selectedText: "Los resultados obtenidos muestran una mejora significativa",
      comment: "Excelente análisis de resultados. Muy bien fundamentado.",
      author: {
        name: "Dra. María López",
        avatar: "/placeholder.svg?height=40&width=40",
        role: "Profesora",
      },
      date: "16/03/2023",
    },
  ])

  // Estados para crear anotaciones
  const [showAnnotationDialog, setShowAnnotationDialog] = useState(false)
  const [newAnnotation, setNewAnnotation] = useState("")
  const [annotationType, setAnnotationType] = useState<"point" | "highlight">("point")
  const [annotationPosition, setAnnotationPosition] = useState<{
    pageNumber: number
    x: number
    y: number
    width?: number
    height?: number
    selectedText?: string
  } | null>(null)

  // Estados para selección de texto
  const [isSelecting, setIsSelecting] = useState(false)
  const [selectionStart, setSelectionStart] = useState<{ x: number; y: number } | null>(null)
  const [currentSelection, setCurrentSelection] = useState<{
    x: number
    y: number
    width: number
    height: number
  } | null>(null)

  const pageRef = useRef<HTMLDivElement>(null)

  function onDocumentLoadSuccess({ numPages }: { numPages: number }) {
    setNumPages(numPages)
    setLoading(false)
  }

  // Manejar clic en el PDF para anotaciones de punto
  const handlePageClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!canComment || isSelecting) return

      const rect = e.currentTarget.getBoundingClientRect()
      const x = ((e.clientX - rect.left) / rect.width) * 100
      const y = ((e.clientY - rect.top) / rect.height) * 100

      setAnnotationPosition({ pageNumber, x, y })
      setAnnotationType("point")
      setShowAnnotationDialog(true)
    },
    [canComment, isSelecting, pageNumber],
  )

  // Manejar selección de texto para highlights
  const handleMouseDown = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!canComment) return

      const rect = e.currentTarget.getBoundingClientRect()
      const x = ((e.clientX - rect.left) / rect.width) * 100
      const y = ((e.clientY - rect.top) / rect.height) * 100

      setIsSelecting(true)
      setSelectionStart({ x, y })
      setCurrentSelection(null)
    },
    [canComment],
  )

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!isSelecting || !selectionStart) return

      const rect = e.currentTarget.getBoundingClientRect()
      const x = ((e.clientX - rect.left) / rect.width) * 100
      const y = ((e.clientY - rect.top) / rect.height) * 100

      setCurrentSelection({
        x: Math.min(selectionStart.x, x),
        y: Math.min(selectionStart.y, y),
        width: Math.abs(x - selectionStart.x),
        height: Math.abs(y - selectionStart.y),
      })
    },
    [isSelecting, selectionStart],
  )

  const handleMouseUp = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!isSelecting || !currentSelection) {
        setIsSelecting(false)
        setSelectionStart(null)
        setCurrentSelection(null)
        return
      }

      // Solo crear highlight si la selección es suficientemente grande
      if (currentSelection.width > 5 && currentSelection.height > 2) {
        setAnnotationPosition({
          pageNumber,
          x: currentSelection.x,
          y: currentSelection.y,
          width: currentSelection.width,
          height: currentSelection.height,
          selectedText: "Texto seleccionado", // En una implementación real, extraerías el texto
        })
        setAnnotationType("highlight")
        setShowAnnotationDialog(true)
      }

      setIsSelecting(false)
      setSelectionStart(null)
      setCurrentSelection(null)
    },
    [isSelecting, currentSelection, pageNumber],
  )

  const handleAddAnnotation = () => {
    if (!annotationPosition || !newAnnotation.trim()) return

    const newAnnotationObj: PdfAnnotation = {
      id: Date.now().toString(),
      pageNumber: annotationPosition.pageNumber,
      type: annotationType,
      x: annotationPosition.x,
      y: annotationPosition.y,
      width: annotationPosition.width,
      height: annotationPosition.height,
      selectedText: annotationPosition.selectedText,
      comment: newAnnotation,
      author: {
        name: "Tu Nombre",
        avatar: "/placeholder.svg?height=40&width=40",
        role: "Estudiante",
      },
      date: new Date().toLocaleDateString(),
    }

    setAnnotations([...annotations, newAnnotationObj])
    setNewAnnotation("")
    setAnnotationPosition(null)
    setShowAnnotationDialog(false)
  }

  const handleDeleteAnnotation = (id: string) => {
    setAnnotations(annotations.filter((a) => a.id !== id))
  }

  const filteredAnnotations = annotations.filter((a) => a.pageNumber === pageNumber)

  return (
    <div className="space-y-4">
      {/* Controles del PDF */}
      <div className="flex justify-between items-center">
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
            <span>de {numPages || "-"}</span>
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

      {/* Instrucciones */}
      {canComment && (
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-4 text-sm text-gray-600">
              <div className="flex items-center gap-1">
                <MessageCircle className="w-4 h-4" />
                <span>Clic para comentar</span>
              </div>
              <div className="flex items-center gap-1">
                <Highlighter className="w-4 h-4" />
                <span>Arrastra para resaltar</span>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Visor PDF */}
      <div className="border rounded-lg overflow-auto bg-gray-100 p-4 flex justify-center">
        {loading && (
          <div className="flex items-center justify-center h-[600px] w-full">
            <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
          </div>
        )}

        <div ref={pageRef} className="relative">
          <Document file={url} onLoadSuccess={onDocumentLoadSuccess} loading={null}>
            <div
              className="relative cursor-crosshair select-none"
              onClick={handlePageClick}
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
            >
              <Page
                pageNumber={pageNumber}
                scale={scale}
                renderTextLayer={false}
                renderAnnotationLayer={false}
                className="shadow-lg"
              />

              {/* Selección actual */}
              {currentSelection && (
                <div
                  className="absolute border-2 border-blue-400 bg-blue-200 bg-opacity-30"
                  style={{
                    left: `${currentSelection.x}%`,
                    top: `${currentSelection.y}%`,
                    width: `${currentSelection.width}%`,
                    height: `${currentSelection.height}%`,
                  }}
                />
              )}

              {/* Anotaciones existentes */}
              {filteredAnnotations.map((annotation) => (
                <div key={annotation.id}>
                  {annotation.type === "highlight" && (
                    <div
                      className="absolute bg-yellow-200 bg-opacity-50 border border-yellow-400"
                      style={{
                        left: `${annotation.x}%`,
                        top: `${annotation.y}%`,
                        width: `${annotation.width}%`,
                        height: `${annotation.height}%`,
                      }}
                    />
                  )}

                  <button
                    className={`absolute w-6 h-6 rounded-full text-white flex items-center justify-center text-xs hover:scale-110 transition-transform ${annotation.type === "highlight"
                        ? "bg-yellow-500 hover:bg-yellow-600"
                        : "bg-blue-500 hover:bg-blue-600"
                      }`}
                    style={{
                      left: `${annotation.x! + (annotation.width || 0)}%`,
                      top: `${annotation.y}%`,
                      transform: "translate(-50%, -50%)",
                    }}
                    onClick={(e) => {
                      e.stopPropagation()
                      // Mostrar popover con el comentario
                    }}
                  >
                    {annotation.type === "highlight" ? (
                      <Highlighter className="w-3 h-3" />
                    ) : (
                      <MessageCircle className="w-3 h-3" />
                    )}
                  </button>
                </div>
              ))}
            </div>
          </Document>
        </div>
      </div>

      {/* Lista de anotaciones de la página actual */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageCircle className="w-5 h-5" />
            Anotaciones en esta página ({filteredAnnotations.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {filteredAnnotations.length > 0 ? (
            <div className="space-y-4">
              {filteredAnnotations.map((annotation) => (
                <div key={annotation.id} className="flex items-start gap-3 p-3 border rounded-lg">
                  <Avatar className="w-8 h-8">
                    <AvatarImage src={annotation.author.avatar || "/placeholder.svg"} alt={annotation.author.name} />
                    <AvatarFallback>{annotation.author.name.charAt(0)}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium text-sm">{annotation.author.name}</span>
                      <Badge variant="secondary" className="text-xs">
                        {annotation.author.role}
                      </Badge>
                      <Badge variant="outline" className="text-xs">
                        {annotation.type === "highlight" ? (
                          <>
                            <Highlighter className="w-3 h-3 mr-1" />
                            Resaltado
                          </>
                        ) : (
                          <>
                            <MessageCircle className="w-3 h-3 mr-1" />
                            Comentario
                          </>
                        )}
                      </Badge>
                      <span className="text-xs text-gray-500">{annotation.date}</span>
                    </div>

                    {annotation.selectedText && (
                      <div className="mb-2 p-2 bg-yellow-50 border-l-4 border-yellow-400 text-sm">
                        <Quote className="w-3 h-3 inline mr-1" />"{annotation.selectedText}"
                      </div>
                    )}

                    <p className="text-sm">{annotation.comment}</p>
                  </div>

                  {canComment && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteAnnotation(annotation.id)}
                      className="text-red-600 hover:text-red-700"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-gray-500 text-center py-4">
              {canComment
                ? "No hay anotaciones en esta página. Haz clic en el documento o selecciona texto para añadir una."
                : "No hay anotaciones en esta página."}
            </p>
          )}
        </CardContent>
      </Card>

      {/* Diálogo para añadir anotación */}
      <Dialog open={showAnnotationDialog} onOpenChange={setShowAnnotationDialog}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>
              {annotationType === "highlight" ? "Añadir comentario al texto resaltado" : "Añadir comentario"}
            </DialogTitle>
            <DialogDescription>
              {annotationType === "highlight"
                ? "Comenta sobre el texto que has seleccionado"
                : `Añade un comentario en la página ${annotationPosition?.pageNumber || pageNumber}`}
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            {annotationPosition?.selectedText && (
              <div className="p-3 bg-yellow-50 border-l-4 border-yellow-400 text-sm">
                <Quote className="w-4 h-4 inline mr-1" />"{annotationPosition.selectedText}"
              </div>
            )}

            <Textarea
              placeholder="Escribe tu comentario aquí..."
              value={newAnnotation}
              onChange={(e) => setNewAnnotation(e.target.value)}
              className="min-h-[100px]"
            />
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAnnotationDialog(false)}>
              Cancelar
            </Button>
            <Button onClick={handleAddAnnotation} disabled={!newAnnotation.trim()}>
              Guardar {annotationType === "highlight" ? "resaltado" : "comentario"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
