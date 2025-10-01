"use client"

import { useState, useEffect } from "react"
import { Star, MessageCircle, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { useAuth } from "@/hooks/use-auth"
import { useToast } from "@/components/ui/use-toast"
import {
    getProjectRatingStats,
    getUserProjectRating,
    createOrUpdateRating,
    getProjectRatings,
    type RatingStats,
    type UserRating,
    type ProjectRating
} from "@/lib/projects"

interface ProjectRatingComponentProps {
    projectId: string
    projectOwnerId: string
    collaboratorIds?: string[] // IDs de los colaboradores del proyecto
    className?: string
}

export default function ProjectRatingComponent({
    projectId,
    projectOwnerId,
    collaboratorIds = [],
    className = ""
}: ProjectRatingComponentProps) {
    const { user } = useAuth()
    const { toast } = useToast()

    const [ratingStats, setRatingStats] = useState<RatingStats>({
        average_rating: 0,
        total_ratings: 0,
        rating_distribution: {
            '5_star': 0,
            '4_star': 0,
            '3_star': 0,
            '2_star': 0,
            '1_star': 0
        }
    })
    const [userRating, setUserRating] = useState<UserRating | null>(null)
    const [allRatings, setAllRatings] = useState<ProjectRating[]>([])
    const [currentRating, setCurrentRating] = useState<number>(0)
    const [currentComment, setCurrentComment] = useState<string>("")
    const [hoveredStar, setHoveredStar] = useState<number>(0)
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [loading, setLoading] = useState(true)
    const [showAllRatings, setShowAllRatings] = useState(false)

    // El usuario no puede puntuar sus propios proyectos NI si es colaborador
    const isOwner = user && user.id === projectOwnerId
    const isCollaborator = user && collaboratorIds.includes(user.id)
    const canRate = user && !isOwner && !isCollaborator

    useEffect(() => {
        loadRatingData()
    }, [projectId, user])

    const loadRatingData = async () => {
        try {
            setLoading(true)

            // Cargar estadísticas generales
            const stats = await getProjectRatingStats(projectId)
            setRatingStats(stats)

            // Cargar rating del usuario actual si está autenticado
            if (user) {
                const userRat = await getUserProjectRating(projectId, user.id)
                setUserRating(userRat)
                if (userRat) {
                    setCurrentRating(userRat.rating)
                    setCurrentComment(userRat.comment || "")
                }
            }

            // Cargar todos los ratings para mostrar comentarios
            const ratings = await getProjectRatings(projectId)
            setAllRatings(ratings)

        } catch (error) {
            console.error("Error loading rating data:", error)
        } finally {
            setLoading(false)
        }
    }

    const handleStarClick = (rating: number) => {
        if (!canRate) return
        setCurrentRating(rating)
    }

    const handleStarHover = (rating: number) => {
        if (!canRate) return
        setHoveredStar(rating)
    }

    const handleSubmitRating = async () => {
        if (!canRate || currentRating === 0) return

        setIsSubmitting(true)
        try {
            const result = await createOrUpdateRating(projectId, currentRating, currentComment)

            if (result.success) {
                toast({
                    title: "¡Puntuación guardada!",
                    description: userRating ? "Tu puntuación ha sido actualizada." : "Gracias por tu valoración."
                })

                // Recargar datos
                await loadRatingData()
            } else {
                toast({
                    title: "Error",
                    description: result.error || "No se pudo guardar la puntuación",
                    variant: "destructive"
                })
            }
        } catch (error) {
            toast({
                title: "Error",
                description: "Ocurrió un error al guardar la puntuación",
                variant: "destructive"
            })
        } finally {
            setIsSubmitting(false)
        }
    }

    const renderStars = (rating: number, isInteractive: boolean = false, size: "sm" | "md" | "lg" = "md") => {
        const sizeClasses = {
            sm: "w-4 h-4",
            md: "w-5 h-5",
            lg: "w-6 h-6"
        }

        return (
            <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                        key={star}
                        className={`
              ${sizeClasses[size]} 
              ${star <= rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'}
              ${isInteractive && canRate ? 'cursor-pointer hover:text-yellow-400 transition-colors' : ''}
            `}
                        onClick={isInteractive ? () => handleStarClick(star) : undefined}
                        onMouseEnter={isInteractive ? () => handleStarHover(star) : undefined}
                        onMouseLeave={isInteractive ? () => setHoveredStar(0) : undefined}
                    />
                ))}
            </div>
        )
    }

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString('es-ES', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
        })
    }

    if (loading) {
        return (
            <Card className={className}>
                <CardHeader>
                    <div className="flex items-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Cargando puntuaciones...</span>
                    </div>
                </CardHeader>
            </Card>
        )
    }

    return (
        <div className={`space-y-4 ${className}`}>
            {/* Resumen de puntuaciones */}
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Star className="w-5 h-5 fill-yellow-400 text-yellow-400" />
                        Puntuaciones del Proyecto
                    </CardTitle>
                    <CardDescription>
                        {ratingStats.total_ratings > 0
                            ? `${ratingStats.average_rating}/5 estrellas (${ratingStats.total_ratings} ${ratingStats.total_ratings === 1 ? 'valoración' : 'valoraciones'})`
                            : "Este proyecto aún no tiene valoraciones"
                        }
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="flex items-center gap-4 mb-4">
                        <div className="flex items-center gap-2">
                            {renderStars(ratingStats.average_rating, false, "lg")}
                            <span className="text-2xl font-bold">{ratingStats.average_rating}</span>
                        </div>
                        <div className="text-sm text-gray-500">
                            {ratingStats.total_ratings} {ratingStats.total_ratings === 1 ? 'reseña' : 'reseñas'}
                        </div>
                    </div>

                    {/* Distribución de estrellas */}
                    {ratingStats.total_ratings > 0 && (
                        <div className="space-y-1">
                            {[5, 4, 3, 2, 1].map((stars) => {
                                const count = ratingStats.rating_distribution[`${stars}_star` as keyof typeof ratingStats.rating_distribution]
                                const percentage = ratingStats.total_ratings > 0 ? (count / ratingStats.total_ratings) * 100 : 0

                                return (
                                    <div key={stars} className="flex items-center gap-2 text-sm">
                                        <span className="w-8">{stars}★</span>
                                        <div className="flex-1 bg-gray-200 rounded-full h-2">
                                            <div
                                                className="bg-yellow-400 h-2 rounded-full transition-all"
                                                style={{ width: `${percentage}%` }}
                                            />
                                        </div>
                                        <span className="w-8 text-gray-500">{count}</span>
                                    </div>
                                )
                            })}
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Formulario para puntuar (solo si puede puntuar) */}
            {canRate && (
                <Card>
                    <CardHeader>
                        <CardTitle>
                            {userRating ? "Actualizar tu puntuación" : "Puntúa este proyecto"}
                        </CardTitle>
                        <CardDescription>
                            Comparte tu experiencia para ayudar a otros usuarios
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div>
                            <p className="text-sm font-medium mb-2">Tu puntuación:</p>
                            {renderStars(hoveredStar || currentRating, true, "lg")}
                        </div>

                        <div>
                            <p className="text-sm font-medium mb-2">Comentario (opcional):</p>
                            <Textarea
                                placeholder="Escribe tu opinión sobre este proyecto..."
                                value={currentComment}
                                onChange={(e) => setCurrentComment(e.target.value)}
                                className="min-h-[100px]"
                            />
                        </div>

                        <Button
                            onClick={handleSubmitRating}
                            disabled={currentRating === 0 || isSubmitting}
                            className="w-full"
                        >
                            {isSubmitting ? (
                                <>
                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                    Guardando...
                                </>
                            ) : (
                                userRating ? "Actualizar Puntuación" : "Enviar Puntuación"
                            )}
                        </Button>
                    </CardContent>
                </Card>
            )}

            {/* Mensaje para usuarios no autenticados */}
            {!user && (
                <Card>
                    <CardContent className="pt-6">
                        <p className="text-center text-gray-500">
                            <a href="/login" className="text-blue-600 hover:underline">
                                Inicia sesión
                            </a> para puntuar este proyecto
                        </p>
                    </CardContent>
                </Card>
            )}

            {/* Mensaje para propietarios */}
            {user && isOwner && (
                <Card>
                    <CardContent className="pt-6">
                        <p className="text-center text-gray-500">
                            No puedes puntuar tu propio proyecto
                        </p>
                    </CardContent>
                </Card>
            )}

            {/* Mensaje para colaboradores */}
            {user && isCollaborator && !isOwner && (
                <Card>
                    <CardContent className="pt-6">
                        <p className="text-center text-gray-500">
                            Los colaboradores no pueden puntuar este proyecto
                        </p>
                    </CardContent>
                </Card>
            )}

            {/* Lista de todas las puntuaciones */}
            {allRatings.length > 0 && (
                <Card>
                    <CardHeader>
                        <div className="flex items-center justify-between">
                            <CardTitle className="flex items-center gap-2">
                                <MessageCircle className="w-5 h-5" />
                                Reseñas de Usuarios
                            </CardTitle>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setShowAllRatings(!showAllRatings)}
                            >
                                {showAllRatings ? "Ocultar" : `Ver todas (${allRatings.length})`}
                            </Button>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-4">
                            {(showAllRatings ? allRatings : allRatings.slice(0, 3)).map((rating: any) => (
                                <div key={rating.id} className="border-b pb-4 last:border-b-0">
                                    <div className="flex items-start gap-3">
                                        <Avatar className="w-10 h-10">
                                            <AvatarImage src={rating.profiles?.avatar_url || ""} />
                                            <AvatarFallback>
                                                {rating.profiles?.full_name?.[0] || "U"}
                                            </AvatarFallback>
                                        </Avatar>
                                        <div className="flex-1">
                                            <div className="flex items-center gap-2 mb-1">
                                                <span className="font-medium">
                                                    {rating.profiles?.full_name || "Usuario Anónimo"}
                                                </span>
                                                <div className="flex items-center gap-1">
                                                    {renderStars(rating.rating, false, "sm")}
                                                </div>
                                                <span className="text-xs text-gray-500">
                                                    {formatDate(rating.created_at)}
                                                </span>
                                            </div>
                                            {rating.comment && (
                                                <p className="text-sm text-gray-600 mt-1">
                                                    {rating.comment}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>
            )}
        </div>
    )
}
