"use client"

import React, { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { X, Plus, Loader2, Trash2, MoreHorizontal } from "lucide-react"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import Image from "next/image"
import { useAuth } from "@/hooks/use-auth"
import type { CommentWithProfile } from "@/lib/comments"
import { getComments, createComment, deleteComment } from "@/lib/comments"

interface ImageCommentModalProps {
  imageUrl: string
  projectId: string
  imageIndex: number
  onClose: () => void
  onCommentAdded?: (comment: CommentWithProfile) => void
  onCommentDeleted?: (commentId: string) => void
}

export default function ImageCommentModal({ imageUrl, projectId, imageIndex, onClose, onCommentAdded, onCommentDeleted }: ImageCommentModalProps) {
  const { user } = useAuth()
  const [comments, setComments] = useState<CommentWithProfile[]>([])
  const [loadingComments, setLoadingComments] = useState(true)
  const [showAddComment, setShowAddComment] = useState(false)
  const [newComment, setNewComment] = useState("")
  const [newCommentPosition, setNewCommentPosition] = useState<{ x: number; y: number; isBottom: boolean } | null>(null)
  const [activeCommentId, setActiveCommentId] = useState<string | null>(null)

  useEffect(() => {
    const fetchComments = async () => {
      try {
        setLoadingComments(true)
        const imageComments = await getComments(projectId, { imageIndex })
        setComments(imageComments)
      } catch (error) {
        console.error("Error fetching image comments:", error)
      } finally {
        setLoadingComments(false)
      }
    }
    fetchComments()
  }, [projectId, imageIndex])

  const handleImageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    // Prioridad 1: No hacer nada si el clic es en una anotación o su tooltip
    if ((e.target as HTMLElement).closest('[data-annotation-element]')) {
      return;
    }

    // Si el formulario de añadir comentario está abierto, no hacer nada
    if (showAddComment) {
      return;
    }

    // Si un tooltip de comentario está abierto, cerrarlo
    if (activeCommentId) {
      setActiveCommentId(null);
      return;
    }

    // Si llegamos aquí, se puede crear un nuevo comentario
    if (!user) return;

    const rect = e.currentTarget.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * 100
    const y = ((e.clientY - rect.top) / rect.height) * 100

    const isTooClose = comments.some(comment => {
      if (comment.position_x == null || comment.position_y == null) return false;
      const distance = Math.sqrt(Math.pow(comment.position_x - x, 2) + Math.pow(comment.position_y - y, 2));
      return distance < 5; // Umbral de distancia
    });

    if (isTooClose) return;

    // Determinar si está en la mitad inferior para mostrar el tooltip hacia arriba
    const isBottom = y > 50;

    setNewCommentPosition({ x, y, isBottom })
    setShowAddComment(true)
  }

  const handleAddComment = async () => {
    if (!newComment.trim() || !newCommentPosition || !user) return

    try {
      const created = await createComment({
        project_id: projectId,
        content: newComment,
        type: 'image_annotation',
        position_x: newCommentPosition.x,
        position_y: newCommentPosition.y,
        image_index: imageIndex,
      })

      const newCommentWithProfile: CommentWithProfile = {
        ...created,
        profiles: {
          full_name: user.user_metadata.full_name,
          avatar_url: user.user_metadata.avatar_url,
          role: user.user_metadata.role
        }
      }

      setComments(prev => [...prev, newCommentWithProfile])
      setNewComment("")
      setNewCommentPosition(null)
      setShowAddComment(false)

      // Notificar a la página padre que se añadió un comentario
      if (onCommentAdded) {
        onCommentAdded(newCommentWithProfile)
      }
    } catch (error) {
      console.error("Failed to add image comment:", error)
    }
  }

  const handleDeleteComment = async (commentId: string) => {
    try {
      await deleteComment(commentId)
      setComments(prev => prev.filter(c => c.id !== commentId))

      // Notificar a la página padre que se eliminó un comentario
      if (onCommentDeleted) {
        onCommentDeleted(commentId)
      }
    } catch (error) {
      console.error("Failed to delete comment:", error)
    }
  }

  const handleWrapperClick = () => {
    if (showAddComment) return;
    setActiveCommentId(null);
  }

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="max-w-6xl w-full h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>
            Anotaciones en Imagen
          </DialogTitle>
        </DialogHeader>

        <div
          className="relative flex-1 min-h-0 border rounded-lg overflow-visible cursor-crosshair"
          onClick={handleImageClick}
        >
          <Image src={imageUrl || "/placeholder.svg"} alt="Imagen del proyecto" fill className="object-contain rounded-lg" />

          {/* Comentarios existentes */}
          {comments.map((comment, index) => (
            <div key={comment.id} className="absolute" style={{ left: `${comment.position_x}%`, top: `${comment.position_y}%` }}>
              <div
                data-annotation-element="true"
                className="w-6 h-6 rounded-full flex items-center justify-center bg-red-500 text-white text-xs font-bold shadow-lg cursor-pointer hover:scale-110 transition-transform -translate-x-1/2 -translate-y-1/2"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveCommentId(prevId => prevId === comment.id ? null : comment.id);
                  setShowAddComment(false);
                }}
                title={`${comment.profiles?.full_name}: ${comment.content}`}
              >
                {index + 1}
              </div>
              {/* Tooltip de Comentario */}
              {activeCommentId === comment.id && (
                <div
                  data-annotation-element="true"
                  className={`absolute left-1/2 -translate-x-1/2 p-3 bg-white rounded-lg shadow-2xl border z-20 w-64 ${(comment.position_y ?? 0) > 50 ? 'bottom-full mb-2' : 'top-full mt-2'
                    }`}
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-start gap-2">
                    <Avatar className="w-6 h-6">
                      <AvatarImage src={comment.profiles?.avatar_url || ''} />
                      <AvatarFallback className="text-xs">{comment.profiles?.full_name?.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <p className="font-medium text-sm">{comment.profiles?.full_name}</p>
                        {user?.id === comment.user_id && (
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
                                <MoreHorizontal className="h-3 w-3" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent>
                              <DropdownMenuItem onClick={() => handleDeleteComment(comment.id)} className="text-red-500">
                                <Trash2 className="h-3 w-3 mr-2" />
                                Eliminar
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        )}
                      </div>
                      <p className="text-sm text-gray-700">{comment.content}</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}

          {/* Formulario para nuevo comentario */}
          {showAddComment && newCommentPosition && (
            <div
              className="absolute p-4 bg-white rounded-lg shadow-2xl border z-20"
              style={{
                left: `${newCommentPosition.x}%`,
                top: `${newCommentPosition.y}%`,
                transform: newCommentPosition.isBottom ? 'translate(-50%, calc(-100% - 20px))' : 'translate(-50%, 20px)'
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <h4 className="font-medium mb-2">Nuevo comentario</h4>
              <Textarea
                placeholder="Escribe tu anotación..."
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                className="mb-3 w-64"
              />
              <div className="flex gap-2 justify-end">
                <Button variant="ghost" size="sm" onClick={() => { setShowAddComment(false); setNewCommentPosition(null); }}>
                  Cancelar
                </Button>
                <Button size="sm" onClick={handleAddComment}>
                  Guardar
                </Button>
              </div>
            </div>
          )}
        </div>
        <p className="text-sm text-gray-600 mt-2 flex-shrink-0">
          {user ? "Haz clic en cualquier parte de la imagen para añadir un comentario." : "Inicia sesión para añadir comentarios."}
        </p>
      </DialogContent>
    </Dialog>
  )
}
