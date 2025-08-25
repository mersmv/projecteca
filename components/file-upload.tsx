"use client"

import { useState, useCallback } from "react"
import { useDropzone } from "react-dropzone"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { X, Upload, FileText, ImageIcon, File, AlertCircle, CheckCircle } from "lucide-react"
import Image from "next/image"
import { upload, uploadMultipleFiles, type UploadedFile } from "@/lib/storage"

interface FileUploadProps {
  onFilesUploaded: (files: UploadedFile[]) => void
  acceptedTypes?: Record<string, string[]>
  maxFiles?: number
  maxSize?: number
  projectId?: string
}

interface FileUploadStatus {
  file: File
  status: 'pending' | 'uploading' | 'completed' | 'error'
  progress: number
  error?: string
  uploadedFile?: UploadedFile
}

export default function FileUpload({
  onFilesUploaded,
  acceptedTypes = {
    "image/*": [".jpeg", ".png", ".jpg", ".gif", ".webp"],
    "application/pdf": [".pdf"],
    "application/msword": [".doc"],
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"],
    "application/vnd.ms-powerpoint": [".ppt"],
    "application/vnd.openxmlformats-officedocument.presentationml.presentation": [".pptx"],
  },
  maxFiles = 10,
  maxSize = 50 * 1024 * 1024, // 50MB
  projectId,
}: FileUploadProps) {
  const [fileStatuses, setFileStatuses] = useState<FileUploadStatus[]>([])
  const [uploading, setUploading] = useState(false)
  const [completedFiles, setCompletedFiles] = useState<UploadedFile[]>([])

  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      const newFileStatuses: FileUploadStatus[] = acceptedFiles.map(file => ({
        file,
        status: 'pending',
        progress: 0
      }))

      setFileStatuses(prev => [...prev, ...newFileStatuses].slice(0, maxFiles))
    },
    [maxFiles],
  )

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: acceptedTypes,
    maxSize,
    maxFiles,
  })

  const uploadFiles = async () => {
    console.log("🔍 FileUpload: projectId recibido:", projectId)
    console.log("🔍 FileUpload: archivos pendientes:", fileStatuses.length)

    if (!projectId || fileStatuses.length === 0) {
      console.log("❌ FileUpload: No se puede subir. ProjectId:", projectId, "Archivos:", fileStatuses.length)
      return
    }

    setUploading(true)

    try {
      const filesToUpload = fileStatuses
        .filter(fs => fs.status === 'pending')
        .map(fs => fs.file)

      if (filesToUpload.length === 0) {
        setUploading(false)
        return
      }

      console.log("🚀 Iniciando subida de", filesToUpload.length, "archivos para proyecto:", projectId)

      // La gestión de progreso ahora está integrada en uploadMultipleFiles
      const uploadedFiles = await uploadMultipleFiles(
        filesToUpload,
        projectId,
        (progress, file) => {
          setFileStatuses(prev => prev.map(fs =>
            fs.file.name === file.name
              ? { ...fs, status: 'uploading' as const, progress }
              : fs
          ))
        }
      )

      // Marcar todos como completados al final
      setFileStatuses(prev => prev.map(fs => {
        const uploaded = uploadedFiles.find(uf => uf.name === fs.file.name)
        if (uploaded) {
          return { ...fs, status: 'completed' as const, progress: 100, uploadedFile: uploaded }
        }
        return fs
      }))

      // Notificar a la página padre con los archivos subidos
      onFilesUploaded(uploadedFiles)

      console.log("🎉 Subida completada. Total archivos:", uploadedFiles.length)

    } catch (error: any) {
      console.error("❌ Error en subida de archivos:", error)

      // Marcar archivos fallidos
      setFileStatuses(prev => prev.map(fs =>
        fs.status === 'uploading' || fs.status === 'pending'
          ? { ...fs, status: 'error' as const, error: error.message || "Error desconocido" }
          : fs
      ))
    } finally {
      setUploading(false)
    }
  }

  const removeFile = (index: number) => {
    setFileStatuses(prev => prev.filter((_, i) => i !== index))
  }

  const removeCompletedFile = (fileId: string) => {
    const newCompletedFiles = completedFiles.filter(f => f.id !== fileId)
    setCompletedFiles(newCompletedFiles)
    onFilesUploaded(newCompletedFiles)

    // También remover de fileStatuses si está ahí
    setFileStatuses(prev => prev.filter(fs => fs.uploadedFile?.id !== fileId))
  }

  const retryFailedUploads = () => {
    setFileStatuses(prev => prev.map(fs =>
      fs.status === 'error'
        ? { ...fs, status: 'pending' as const, progress: 0, error: undefined }
        : fs
    ))
  }

  const getFileIcon = (file: File) => {
    if (file.type.startsWith("image/")) {
      return <ImageIcon className="w-5 h-5" />
    } else if (file.type === "application/pdf") {
      return <FileText className="w-5 h-5" />
    } else {
      return <File className="w-5 h-5" />
    }
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes"
    const k = 1024
    const sizes = ["Bytes", "KB", "MB", "GB"]
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return Number.parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i]
  }

  const getStatusIcon = (status: FileUploadStatus) => {
    switch (status.status) {
      case 'completed':
        return <CheckCircle className="w-5 h-5 text-green-500" />
      case 'error':
        return <AlertCircle className="w-5 h-5 text-red-500" />
      case 'uploading':
        return (
          <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
        )
      default:
        return null
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'border-green-200 bg-green-50'
      case 'error':
        return 'border-red-200 bg-red-50'
      case 'uploading':
        return 'border-blue-200 bg-blue-50'
      default:
        return 'border-gray-200'
    }
  }

  const pendingCount = fileStatuses.filter(fs => fs.status === 'pending').length
  const errorCount = fileStatuses.filter(fs => fs.status === 'error').length
  const completedCount = fileStatuses.filter(fs => fs.status === 'completed').length

  return (
    <div className="space-y-4 w-full max-w-full">
      {/* Zona de subida */}
      <Card className="w-full">
        <CardContent className="p-6">
          <div
            {...getRootProps()}
            className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${isDragActive ? "border-blue-500 bg-blue-50" : "border-gray-300 hover:border-gray-400"
              }`}
          >
            <input {...getInputProps()} />
            <Upload className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            {isDragActive ? (
              <p className="text-blue-600">Suelta los archivos aquí...</p>
            ) : (
              <div>
                <p className="text-gray-600 mb-2">
                  Arrastra y suelta archivos aquí, o{" "}
                  <span className="text-blue-600 font-medium">haz clic para seleccionar</span>
                </p>
                <p className="text-sm text-gray-500">
                  Máximo {maxFiles} archivos • Tamaño máximo: {formatFileSize(maxSize)}
                </p>
                <p className="text-xs text-gray-400 mt-1">
                  Formatos soportados: Imágenes (JPG, PNG, GIF, WebP), PDF, Word, PowerPoint
                </p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Archivos pendientes y en progreso */}
      {fileStatuses.length > 0 && (
        <Card className="w-full overflow-hidden">
          <CardContent className="p-4">
            <div className="flex justify-between items-center mb-4">
              <div>
                <h3 className="font-medium">
                  Archivos ({fileStatuses.length})
                </h3>
                <p className="text-sm text-gray-500">
                  {completedCount} completados • {pendingCount} pendientes • {errorCount} errores
                </p>
              </div>
              <div className="flex gap-2">
                {errorCount > 0 && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={retryFailedUploads}
                    disabled={uploading}
                  >
                    Reintentar errores
                  </Button>
                )}
                <Button
                  onClick={uploadFiles}
                  disabled={uploading || !projectId || pendingCount === 0}
                  size="sm"
                >
                  {uploading ? "Subiendo..." : `Subir ${pendingCount} archivo${pendingCount !== 1 ? 's' : ''}`}
                </Button>
              </div>
            </div>

            {/* Lista de archivos mejorada */}
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {fileStatuses.map((fileStatus, index) => (
                <div key={index} className={`flex items-center gap-3 p-3 border rounded-lg w-full ${getStatusColor(fileStatus.status)}`}>
                  {fileStatus.file.type.startsWith("image/") ? (
                    <div className="relative w-12 h-12 rounded overflow-hidden">
                      <Image
                        src={URL.createObjectURL(fileStatus.file) || "/placeholder.svg"}
                        alt={fileStatus.file.name}
                        fill
                        className="object-cover"
                      />
                    </div>
                  ) : (
                    <div className="w-12 h-12 bg-gray-100 rounded flex items-center justify-center text-gray-500">
                      {getFileIcon(fileStatus.file)}
                    </div>
                  )}

                  <div className="flex-1 min-w-0 overflow-hidden">
                    <div className="flex items-center gap-2">
                      <p className="font-medium truncate max-w-xs">{fileStatus.file.name}</p>
                      {getStatusIcon(fileStatus)}
                    </div>
                    <p className="text-sm text-gray-500">
                      {formatFileSize(fileStatus.file.size)} • {fileStatus.file.type || "Archivo"}
                    </p>

                    {/* Barra de progreso */}
                    {fileStatus.status === 'uploading' && (
                      <div className="mt-2 w-full max-w-full">
                        <Progress value={fileStatus.progress} className="w-full" />
                        <p className="text-xs text-gray-500 mt-1">{Math.round(fileStatus.progress)}% completado</p>
                      </div>
                    )}

                    {/* Mensaje de error */}
                    {fileStatus.status === 'error' && fileStatus.error && (
                      <p className="text-xs text-red-600 mt-1">{fileStatus.error}</p>
                    )}

                    {/* Estado completado */}
                    {fileStatus.status === 'completed' && (
                      <p className="text-xs text-green-600 mt-1">✅ Archivo subido exitosamente</p>
                    )}
                  </div>

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      if (fileStatus.status === 'completed' && fileStatus.uploadedFile) {
                        removeCompletedFile(fileStatus.uploadedFile.id)
                      } else {
                        removeFile(index)
                      }
                    }}
                    className="text-red-500 hover:text-red-700"
                    disabled={fileStatus.status === 'uploading'}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Archivos completados (si hay algunos) */}
      {completedFiles.length > 0 && (
        <Card>
          <CardContent className="p-4">
            <h3 className="font-medium mb-3">Archivos subidos ({completedFiles.length})</h3>
            <div className="space-y-2">
              {completedFiles.map((file) => (
                <div key={file.id} className="flex items-center gap-3 p-2 border border-green-200 bg-green-50 rounded">
                  <CheckCircle className="w-5 h-5 text-green-500" />
                  <div className="flex-1">
                    <p className="font-medium text-sm">{file.name}</p>
                    <p className="text-xs text-gray-500">{formatFileSize(file.size)}</p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => removeCompletedFile(file.id)}
                    className="text-red-500 hover:text-red-700"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
