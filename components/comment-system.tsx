"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { MessageCircle, MoreHorizontal, Trash2 } from "lucide-react"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import type { CommentWithProfile } from "@/lib/comments"
import { useAuth } from "@/hooks/use-auth"
import { formatDistanceToNow } from 'date-fns'
import { es } from 'date-fns/locale'
import Link from "next/link"

interface CommentSystemProps {
  projectId: string
  comments: CommentWithProfile[]
  onAddComment: (newComment: CommentWithProfile) => void
  onDeleteComment: (commentId: string) => void
}

export default function CommentSystem({
  projectId,
  comments,
  onAddComment,
  onDeleteComment
}: CommentSystemProps) {
  const { user } = useAuth()
  const [newComment, setNewComment] = useState("")
  const [loading, setLoading] = useState(false)

  const handleSubmitComment = async () => {
    if (!newComment.trim() || !user) return

    setLoading(true)
    try {
      // La función createComment ahora se importa y se usa directamente
      const { createComment } = await import("@/lib/comments")
      const created = await createComment({
        project_id: projectId,
        content: newComment,
        type: 'general',
      })
      
      // Para mostrar el nuevo comentario inmediatamente, necesitamos el perfil
      const newCommentWithProfile: CommentWithProfile = {
        ...created,
        profiles: {
            full_name: user.user_metadata.full_name,
            avatar_url: user.user_metadata.avatar_url,
            role: user.user_metadata.role
        }
      }

      onAddComment(newCommentWithProfile)
      setNewComment("")
    } catch (error) {
      console.error("Failed to post comment:", error)
      // Aquí podrías mostrar un toast de error al usuario
    } finally {
      setLoading(false)
    }
  }
  
  const handleDelete = async (commentId: string) => {
    try {
        const { deleteComment } = await import("@/lib/comments")
        await deleteComment(commentId)
        onDeleteComment(commentId)
    } catch (error) {
        console.error("Failed to delete comment:", error)
    }
  }


  const CommentItem = ({ comment }: { comment: CommentWithProfile }) => (
    <div className="mb-6 flex gap-3">
      <Avatar className="h-10 w-10">
        <AvatarImage src={comment.profiles?.avatar_url || "/placeholder-user.jpg"} alt={comment.profiles?.full_name || "Usuario"} />
        <AvatarFallback>{comment.profiles?.full_name?.charAt(0) || "U"}</AvatarFallback>
      </Avatar>

      <div className="flex-1">
        <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 mb-1">
                <span className="font-medium">{comment.profiles?.full_name || "Usuario"}</span>
                <Badge variant="secondary" className="text-xs">
                    {comment.profiles?.role || "student"}
                </Badge>
                <span className="text-sm text-gray-500">
                  {formatDistanceToNow(new Date(comment.created_at), { addSuffix: true, locale: es })}
                </span>
            </div>
            {user?.id === comment.user_id && (
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="sm" className="text-gray-500 h-6 w-6 p-0">
                        <MoreHorizontal className="h-4 w-4" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                        <DropdownMenuItem onClick={() => handleDelete(comment.id)} className="text-red-500">
                            <Trash2 className="h-4 w-4 mr-2" />
                            Eliminar
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            )}
        </div>

        <p className="text-gray-900 leading-relaxed">{comment.content}</p>
      </div>
    </div>
  )

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MessageCircle className="h-5 w-5" />
          Comentarios ({comments.length})
        </CardTitle>
      </CardHeader>
      <CardContent>
        {/* New Comment Form */}
        {user ? (
            <div className="mb-6">
              <div className="flex gap-3">
                <Avatar className="h-10 w-10">
                  <AvatarImage src={user?.user_metadata.avatar_url || "/placeholder-user.jpg"} alt={user?.user_metadata.full_name} />
                  <AvatarFallback>{user?.user_metadata.full_name?.charAt(0) || "U"}</AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <Textarea
                    placeholder="Escribe un comentario constructivo sobre este proyecto..."
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    className="mb-3"
                    rows={3}
                    disabled={loading}
                  />
                  <div className="flex justify-between items-center">
                    <p className="text-sm text-gray-500">Sé respetuoso y constructivo.</p>
                    <Button onClick={handleSubmitComment} disabled={!newComment.trim() || loading}>
                      {loading ? "Comentando..." : "Comentar"}
                    </Button>
                  </div>
                </div>
              </div>
            </div>
        ) : (
            <Card className="mb-6 bg-gray-50 border">
              <CardContent className="p-6 text-center">
                <p className="text-gray-600 mb-4">
                  Inicia sesión para poder comentar en este proyecto.
                </p>
                <Button asChild>
                  <Link href="/login">Iniciar Sesión</Link>
                </Button>
              </CardContent>
            </Card>
        )}


        {/* Comments List */}
        <div className="space-y-6">
          {comments.length > 0 ? (
            comments.map((comment) => <CommentItem key={comment.id} comment={comment} />)
          ) : (
            <div className="text-center py-8">
              <MessageCircle className="h-12 w-12 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500">Aún no hay comentarios</p>
              <p className="text-sm text-gray-400">Sé el primero en comentar este proyecto.</p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
