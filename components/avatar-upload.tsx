"use client"

import { useState, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Upload, X, User, Loader2, CheckCircle } from "lucide-react"
import Image from "next/image"
import { uploadAvatar, deleteUserAvatar } from "@/lib/storage"
import { createClient } from "@/lib/supabase"
import { useToast } from "@/components/ui/use-toast"

interface AvatarUploadProps {
    currentAvatarUrl: string | null
    userId: string
    onAvatarUpdated: (newAvatarUrl: string) => void
    className?: string
}

export default function AvatarUpload({
    currentAvatarUrl,
    userId,
    onAvatarUpdated,
    className = ""
}: AvatarUploadProps) {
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

        if (file.size > 5 * 1024 * 1024) { // 5MB
            toast({
                title: "Archivo demasiado grande",
                description: "El archivo debe ser menor a 5MB",
                variant: "destructive"
            })
            return
        }

        try {
            setUploading(true)
            setProgress(0)

            // Subir nuevo avatar
            const newAvatarUrl = await uploadAvatar(file, userId, (progress) => {
                setProgress(progress)
            })

            // Eliminar avatar anterior si existe
            if (currentAvatarUrl && currentAvatarUrl !== "/placeholder.svg") {
                try {
                    await deleteUserAvatar(userId, currentAvatarUrl)
                } catch (error) {
                    console.warn("No se pudo eliminar avatar anterior:", error)
                }
            }

            // Actualizar perfil en la base de datos
            const supabase = createClient()
            const { error } = await supabase
                .from('profiles')
                .update({ avatar_url: newAvatarUrl })
                .eq('id', userId)

            if (error) {
                throw new Error(`Error actualizando perfil: ${error.message}`)
            }

            // Notificar al componente padre
            onAvatarUpdated(newAvatarUrl)

            toast({
                title: "Avatar actualizado",
                description: "Tu foto de perfil se ha actualizado correctamente",
            })

        } catch (error: any) {
            console.error("Error subiendo avatar:", error)
            toast({
                title: "Error al subir avatar",
                description: error.message || "No se pudo subir el avatar",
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
        if (e.target.files && e.target.files[0]) {
            handleFileSelect(e.target.files[0])
        }
    }

    const openFileDialog = () => {
        fileInputRef.current?.click()
    }

    return (
        <div className={`space-y-4 ${className}`}>
            {/* Avatar actual con indicador de edición */}
            <div className="flex flex-col items-center">
                <div className="relative w-32 h-32 mb-4">
                    <Image
                        src={currentAvatarUrl || "/placeholder.svg"}
                        alt="Avatar actual"
                        fill
                        className="rounded-full object-cover border-4 border-white shadow-lg"
                    />
                    {uploading && (
                        <div className="absolute inset-0 bg-black bg-opacity-50 rounded-full flex items-center justify-center">
                            <Loader2 className="w-8 h-8 animate-spin text-white" />
                        </div>
                    )}
                    {/* Indicador de que se está editando */}
                    <div className="absolute -top-2 -right-2 bg-blue-500 text-white rounded-full w-6 h-6 flex items-center justify-center">
                        <svg
                            xmlns="http://www.w3.org/2000/svg"
                            width="12"
                            height="12"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                            <polyline points="17 8 12 3 7 8"></polyline>
                            <line x1="12" y1="3" x2="12" y2="15"></line>
                        </svg>
                    </div>
                </div>

                {/* Mensaje de estado */}
                <p className="text-sm text-blue-600 font-medium mb-2">
                    {uploading ? "Subiendo nueva foto..." : "Edita tu foto de perfil"}
                </p>
            </div>

            {/* Área de subida mejorada */}
            <Card className="border-2 border-dashed border-gray-300 hover:border-blue-400 transition-colors">
                <CardContent className="p-6">
                    <div
                        className={`text-center space-y-4 ${dragActive ? "border-blue-400 bg-blue-50" : ""
                            }`}
                        onDragEnter={handleDrag}
                        onDragLeave={handleDrag}
                        onDragOver={handleDrag}
                        onDrop={handleDrop}
                    >
                        <div className="flex flex-col items-center space-y-2">
                            <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mb-2">
                                <Upload className="w-8 h-8 text-blue-600" />
                            </div>
                            <div>
                                <p className="text-sm text-gray-600">
                                    <span className="font-medium text-blue-600">Haz clic para subir</span> o arrastra y suelta
                                </p>
                                <p className="text-xs text-gray-500 mt-1">
                                    PNG, JPG, GIF hasta 5MB
                                </p>
                            </div>
                        </div>

                        <Button
                            onClick={openFileDialog}
                            disabled={uploading}
                            variant="outline"
                            size="sm"
                            className="px-6"
                        >
                            {uploading ? (
                                <>
                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                    Subiendo...
                                </>
                            ) : (
                                <>
                                    <Upload className="w-4 h-4 mr-2" />
                                    Seleccionar imagen
                                </>
                            )}
                        </Button>

                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            onChange={handleFileInputChange}
                            className="hidden"
                        />
                    </div>

                    {/* Barra de progreso mejorada */}
                    {uploading && (
                        <div className="mt-4 space-y-2">
                            <Progress value={progress} className="w-full" />
                            <p className="text-xs text-gray-500 text-center">
                                Subiendo... {progress}%
                            </p>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Información adicional */}
            <div className="text-center text-xs text-gray-500 bg-gray-50 p-3 rounded-lg">
                <p className="font-medium text-gray-700 mb-1">💡 Consejos para una buena foto:</p>
                <ul className="text-left space-y-1">
                    <li>• Usa una foto clara y bien iluminada</li>
                    <li>• Asegúrate de que tu rostro sea visible</li>
                    <li>• Evita fotos borrosas o muy oscuras</li>
                </ul>
            </div>
        </div>
    )
} 