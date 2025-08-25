"use client"

import { useState, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Upload, X, ImageIcon, Loader2, CheckCircle } from "lucide-react"
import Image from "next/image"
import { uploadCoverImage } from "@/lib/storage"
import { createClient } from "@/lib/supabase"
import { useToast } from "@/components/ui/use-toast"
import type { ProjectWithProfile } from "@/lib/projects"

interface ProjectCoverUploadProps {
    currentCoverUrl: string | null
    projectId: string
    onUploadSuccess: (updatedProject: ProjectWithProfile | null) => void
    className?: string
}

export default function ProjectCoverUpload({
    currentCoverUrl,
    projectId,
    onUploadSuccess,
    className = ""
}: ProjectCoverUploadProps) {
    const [uploading, setUploading] = useState(false)
    const [progress, setProgress] = useState(0)
    const [dragActive, setDragActive] = useState(false)
    const fileInputRef = useRef<HTMLInputElement>(null)
    const { toast } = useToast()



    const handleFileSelect = async (file: File) => {
        if (!file.type.startsWith('image/')) {
            toast({
                title: "Tipo de archivo no válido",
                description: "Solo se permiten archivos de imagen (JPG, PNG, GIF, etc.)",
                variant: "destructive"
            })
            return
        }

        const maxSize = 15 * 1024 * 1024 // 15MB
        if (file.size > maxSize) {
            toast({
                title: "Archivo demasiado grande",
                description: `El archivo (${(file.size / 1024 / 1024).toFixed(2)}MB) debe ser menor a 15MB para la portada`,
                variant: "destructive"
            })
            return
        }

        try {
            setUploading(true)
            setProgress(10)

            const updatedProject = await uploadCoverImage(file, projectId, (progress) => {
                setProgress(progress)
            })

            setProgress(100)
            onUploadSuccess(updatedProject)

            toast({
                title: "✅ Portada actualizada",
                description: "La imagen se ha subido correctamente",
            })

        } catch (error: any) {
            toast({
                title: "Error al subir portada",
                description: error.message || "No se pudo subir la imagen. Verifica tu conexión.",
                variant: "destructive"
            })
        } finally {
            setUploading(false)
            setProgress(0)
        }
    }

    const handleDrag = (e: React.DragEvent) => {
        e.preventDefault()
        e.stopPropagation()
        if (e.type === "dragenter" || e.type === "dragover") {
            setDragActive(true)
        } else if (e.type === "dragleave") {
            setDragActive(false)
        }
    }

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault()
        e.stopPropagation()
        setDragActive(false)

        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            handleFileSelect(e.dataTransfer.files[0])
        }
    }

    const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            const file = e.target.files[0]
            handleFileSelect(file)
        }
    }

    const openFileDialog = () => {
        if (fileInputRef.current) {
            fileInputRef.current.value = ''
            fileInputRef.current.click()
        }
    }

    const removeCover = async () => {
        try {
            const supabase = createClient()
            const { error } = await supabase
                .from('projects')
                .update({ cover_image_url: null })
                .eq('id', projectId)

            if (error) {
                throw new Error(`Error eliminando portada: ${error.message}`)
            }

            onUploadSuccess(null)
            toast({
                title: "Portada eliminada",
                description: "La imagen de portada se ha eliminado correctamente",
            })

        } catch (error: any) {
            console.error("Error eliminando portada:", error)
            toast({
                title: "Error al eliminar portada",
                description: error.message || "No se pudo eliminar la imagen de portada",
                variant: "destructive"
            })
        }
    }

    return (
        <div className={`space-y-4 ${className}`}>
            {/* Portada actual */}
            {currentCoverUrl && (
                <div className="relative">
                    <div className="relative w-full h-48 rounded-lg overflow-hidden">
                        <Image
                            src={currentCoverUrl}
                            alt="Portada del proyecto"
                            fill
                            className="object-cover"
                        />
                        <div className="absolute top-2 right-2">
                            <Button
                                onClick={removeCover}
                                variant="destructive"
                                size="sm"
                                className="h-8 w-8 p-0"
                            >
                                <X className="w-4 h-4" />
                            </Button>
                        </div>
                    </div>
                </div>
            )}

            {/* Área de subida sutil */}
            <div className="border border-gray-200 rounded-lg p-4 bg-gray-50/50">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <ImageIcon className="w-5 h-5 text-gray-400" />
                        <div>
                            <p className="text-sm text-gray-600">
                                {currentCoverUrl ? "Imagen de portada actual" : "Sin imagen de portada"}
                            </p>
                            <p className="text-xs text-gray-400">PNG, JPG, GIF, WebP hasta 15MB</p>
                        </div>
                    </div>

                    <Button
                        onClick={openFileDialog}
                        disabled={uploading}
                        variant="ghost"
                        size="sm"
                        className="text-xs"
                    >
                        {uploading ? (
                            <>
                                <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                                Subiendo...
                            </>
                        ) : (
                            <>
                                <Upload className="w-3 h-3 mr-1" />
                                {currentCoverUrl ? "Cambiar" : "Subir"}
                            </>
                        )}
                    </Button>
                </div>

                {/* Barra de progreso */}
                {uploading && (
                    <div className="mt-3 space-y-1">
                        <Progress value={progress} className="w-full h-1" />
                        <p className="text-xs text-gray-400 text-center">
                            Subiendo... {progress}%
                        </p>
                    </div>
                )}

                <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    multiple={false}
                    onChange={handleFileInputChange}
                    className="hidden"
                    style={{ display: 'none' }}
                />
            </div>

            {/* Información adicional */}
            <div className="text-center text-xs text-gray-500">
                <p>La imagen de portada se mostrará en la vista previa del proyecto y en las listas</p>
            </div>
        </div>
    )
} 