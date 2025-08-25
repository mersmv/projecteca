"use client"

import { useState, useEffect } from "react"
import { useParams } from "next/navigation"
import { Document, Page, pdfjs } from "react-pdf"
import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';
import { Button } from "@/components/ui/button";
import { Toggle } from "@/components/ui/toggle";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";

pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

import { Loader2, ZoomIn, ZoomOut, ChevronLeft, ChevronRight, X, MessageSquare } from "lucide-react"
import { useAuth } from "@/hooks/use-auth";
import { getComments, createComment, type CommentWithProfile } from "@/lib/comments";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Textarea } from "@/components/ui/textarea";

// Componente para una sola anotación
const Annotation = ({ comment, index, onClick, isActive }: { comment: CommentWithProfile, index: number, onClick: () => void, isActive: boolean }) => (
    <div className="absolute z-10" style={{ left: `${comment.position_x}%`, top: `${comment.position_y}%` }}>
        <div
            data-annotation-element="true"
            className={`w-6 h-6 rounded-full flex items-center justify-center text-white text-xs font-bold shadow-lg cursor-pointer transition-transform -translate-x-1/2 -translate-y-1/2 ${isActive ? 'bg-blue-500 scale-110' : 'bg-red-500 hover:scale-110'}`}
            onClick={(e) => { e.stopPropagation(); onClick(); }}
            title={`${comment.profiles?.full_name}: ${comment.content}`}
        >
            {index + 1}
        </div>
        {isActive && (
            <div 
                data-annotation-element="true"
                className="absolute top-full left-1/2 mt-2 -translate-x-1/2 p-3 bg-white rounded-lg shadow-2xl border z-20 w-64"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-start gap-2">
                    <Avatar className="w-6 h-6">
                        <AvatarImage src={comment.profiles?.avatar_url || ''} />
                        <AvatarFallback className="text-xs">{comment.profiles?.full_name?.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                        <p className="font-medium text-sm">{comment.profiles?.full_name}</p>
                        <p className="text-sm text-gray-700">{comment.content}</p>
                    </div>
                </div>
            </div>
        )}
    </div>
);


export default function PdfViewerPage() {
    const params = useParams()
    const { user } = useAuth();

    const fileUrl = params.fileId ? decodeURIComponent(params.fileId as string) : ""
    const projectId = params.id as string
    
    const [numPages, setNumPages] = useState<number | null>(null);
    const [pageNumber, setPageNumber] = useState(1);
    const [scale, setScale] = useState(1.5);
    const [comments, setComments] = useState<CommentWithProfile[]>([]);
    const [loadingComments, setLoadingComments] = useState(true);
    const [activeCommentId, setActiveCommentId] = useState<string | null>(null);
    const [isCommentMode, setIsCommentMode] = useState(false);

    // Estado para nueva anotación
    const [showAddComment, setShowAddComment] = useState(false);
    const [newCommentPosition, setNewCommentPosition] = useState<{ x: number, y: number } | null>(null);
    const [newCommentText, setNewCommentText] = useState("");

    useEffect(() => {
        if (!projectId || !pageNumber) return;

        const fetchComments = async () => {
          try {
            setLoadingComments(true);
            const pageComments = await getComments(projectId, { pageNumber });
            setComments(pageComments);
          } catch (error) {
            console.error("Error fetching PDF comments:", error);
          } finally {
            setLoadingComments(false);
          }
        };
        fetchComments();
    }, [projectId, pageNumber]);

    const handlePageClick = (e: React.MouseEvent<HTMLDivElement>) => {
        if (!isCommentMode) return; // Solo funciona en modo comentario

        // Ignorar clics si se está mostrando el formulario o si el clic fue en una anotación
        if ((e.target as HTMLElement).closest('[data-annotation-element]')) {
            return;
        }
        if (!user || showAddComment) return;

        const rect = e.currentTarget.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width) * 100;
        const y = ((e.clientY - rect.top) / rect.height) * 100;
        
        // Evitar añadir comentarios demasiado cerca de otros existentes
        const isTooClose = comments.some(comment => {
            if (comment.position_x == null || comment.position_y == null) return false;
            const distance = Math.sqrt(Math.pow(comment.position_x - x, 2) + Math.pow(comment.position_y - y, 2));
            return distance < 3; // Umbral de distancia (3% del contenedor)
        });

        if (isTooClose) {
            // Opcional: mostrar un toast o feedback al usuario
            return;
        }
        
        setNewCommentPosition({ x, y });
        setShowAddComment(true);
        setActiveCommentId(null);
    };

    const handleSaveComment = async () => {
        if (!newCommentText.trim() || !newCommentPosition || !user) return;
    
        try {
            const created = await createComment({
                project_id: projectId,
                content: newCommentText,
                type: 'pdf_annotation',
                page_number: pageNumber,
                position_x: newCommentPosition.x,
                position_y: newCommentPosition.y,
            });
            
            const newCommentWithProfile: CommentWithProfile = {
                ...created,
                profiles: {
                    full_name: user.user_metadata.full_name,
                    avatar_url: user.user_metadata.avatar_url,
                    role: user.user_metadata.role
                }
            };
    
            setComments(prev => [...prev, newCommentWithProfile]);
            setNewCommentText("");
            setNewCommentPosition(null);
            setShowAddComment(false);
        } catch (error) {
            console.error("Failed to add PDF comment:", error);
        }
    };
    
    function onDocumentLoadSuccess({ numPages }: { numPages: number }) {
        setNumPages(numPages);
    }

    const goToPrevPage = () => setPageNumber(prev => Math.max(prev - 1, 1))
    const goToNextPage = () => setPageNumber(prev => Math.min(prev + 1, numPages || 1))

    const handleWrapperClick = () => {
        if (showAddComment) return;
        setActiveCommentId(null);
    };

    return (
        <div className="flex flex-col h-screen bg-gray-100">
            {/* Header */}
            <header className="flex items-center justify-between p-2 bg-white shadow-md z-10">
                <h1 className="text-lg font-semibold truncate px-4">{decodeURIComponent(fileUrl.split('/').pop() || '')}</h1>
                <div className="flex items-center gap-2">
                    {numPages && (
                        <div className="flex items-center gap-2">
                             <Button onClick={goToPrevPage} disabled={pageNumber <= 1}>
                                <ChevronLeft className="h-5 w-5" />
                            </Button>
                            <span className="text-sm">Página {pageNumber} de {numPages}</span>
                             <Button onClick={goToNextPage} disabled={pageNumber >= numPages}>
                                <ChevronRight className="h-5 w-5" />
                            </Button>
                        </div>
                    )}
                    <div className="flex items-center gap-4 border-l pl-4">
                        <div className="flex items-center space-x-2">
                            <Switch 
                                id="comment-mode" 
                                checked={isCommentMode}
                                onCheckedChange={setIsCommentMode}
                            />
                            <Label htmlFor="comment-mode">Modo Comentario</Label>
                        </div>
                        <div className="flex items-center gap-2 border-l pl-2">
                            <Button onClick={() => setScale(s => s + 0.2)}>
                                <ZoomIn className="h-5 w-5" />
                            </Button>
                            <Button onClick={() => setScale(s => Math.max(s - 0.2, 0.5))}>
                                <ZoomOut className="h-5 w-5" />
                            </Button>
                        </div>
                    </div>
                </div>
            </header>

            {/* PDF Viewer */}
            <main className="flex-1 overflow-auto" onClick={handleWrapperClick}>
                <div className="flex justify-center p-4">
                    <div className="relative shadow-lg">
                        <Document
                            key={fileUrl} // Forzar el redibujado al cambiar de archivo
                            file={fileUrl}
                            onLoadSuccess={onDocumentLoadSuccess}
                            loading={<Loader2 className="w-8 h-8 animate-spin my-10" />}
                            error="Error al cargar el PDF."
                        >
                            <div onClick={handlePageClick} className={`relative ${isCommentMode ? 'cursor-crosshair' : 'cursor-default'}`}>
                                <Page pageNumber={pageNumber} scale={scale} />
                                
                                {comments.map((comment, index) => (
                                    <Annotation 
                                        key={comment.id} 
                                        comment={comment} 
                                        index={index} 
                                        isActive={activeCommentId === comment.id}
                                        onClick={() => {
                                            setActiveCommentId(prevId => prevId === comment.id ? null : comment.id);
                                            setShowAddComment(false);
                                        }} 
                                    />
                                ))}

                                {showAddComment && newCommentPosition && (
                                    <div 
                                        className="absolute p-4 bg-white rounded-lg shadow-2xl border z-20" 
                                        style={{ left: `${newCommentPosition.x}%`, top: `${newCommentPosition.y}%`, transform: 'translate(-50%, 20px)'}}
                                        onClick={(e) => e.stopPropagation()}
                                    >
                                        <h3 className="font-semibold mb-2 text-sm">Añadir Anotación</h3>
                                        <Textarea
                                            className="w-full p-2 border rounded-md text-sm"
                                            rows={3}
                                            value={newCommentText}
                                            onChange={(e) => setNewCommentText(e.target.value)}
                                            placeholder="Escribe tu comentario aquí..."
                                        />
                                        <div className="flex justify-end gap-2 mt-2">
                                            <Button onClick={() => {setShowAddComment(false); setNewCommentPosition(null)}} size="sm" variant="ghost">Cancelar</Button>
                                            <Button onClick={handleSaveComment} size="sm">Guardar</Button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </Document>
                    </div>
                </div>
            </main>
        </div>
    )
}
