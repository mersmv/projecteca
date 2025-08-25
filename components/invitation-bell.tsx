"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Button } from "@/components/ui/button"
import { Bell, Check, X } from "lucide-react"
import { useAuth } from "@/hooks/use-auth"
import { getPendingInvitations, acceptInvitation, rejectInvitation, type Collaborator } from "@/lib/projects"
import { useToast } from "./ui/use-toast"

export default function InvitationBell() {
    const router = useRouter()
    const { user } = useAuth()
    const { toast } = useToast()
    const [invitations, setInvitations] = useState<Collaborator[]>([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        if (!user) return;
        const fetchInvitations = async () => {
            try {
                setLoading(true)
                const data = await getPendingInvitations(user.id)
                setInvitations(data)
            } catch (error) {
                console.error("Error fetching invitations:", error)
            } finally {
                setLoading(false)
            }
        }
        fetchInvitations()
    }, [user])

    const handleAccept = async (id: string) => {
        try {
            await acceptInvitation(id)
            setInvitations(prev => prev.filter(inv => inv.id !== id))
            toast({ title: "Invitación Aceptada", description: "El proyecto ahora aparecerá en tu lista." })
            router.refresh()
        } catch (error) {
            toast({ title: "Error", description: "No se pudo aceptar la invitación.", variant: "destructive" })
        }
    }

    const handleReject = async (id: string) => {
        try {
            await rejectInvitation(id)
            setInvitations(prev => prev.filter(inv => inv.id !== id))
            toast({ title: "Invitación Rechazada" })
        } catch (error) {
            toast({ title: "Error", description: "No se pudo rechazar la invitación.", variant: "destructive" })
        }
    }

    return (
        <Popover>
            <PopoverTrigger asChild>
                <Button variant="ghost" size="icon" className="relative">
                    <Bell className="h-5 w-5" />
                    {invitations.length > 0 && (
                        <span className="absolute top-0 right-0 h-4 w-4 rounded-full bg-red-500 text-white text-xs flex items-center justify-center">
                            {invitations.length}
                        </span>
                    )}
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-80">
                <div className="space-y-4">
                    <h4 className="font-medium leading-none">Invitaciones</h4>
                    {loading ? (
                        <p>Cargando...</p>
                    ) : invitations.length > 0 ? (
                        <div className="space-y-2">
                            {invitations.map(inv => (
                                <div key={inv.id} className="p-2 border rounded-md">
                                    <p className="text-sm font-medium">
                                        Has sido invitado a colaborar en: <span className="font-bold">{inv.projects?.title}</span>
                                    </p>
                                    <div className="flex justify-end gap-2 mt-2">
                                        <Button size="sm" variant="outline" onClick={() => handleAccept(inv.id)}><Check className="h-4 w-4"/></Button>
                                        <Button size="sm" variant="destructive" onClick={() => handleReject(inv.id)}><X className="h-4 w-4"/></Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="text-sm text-muted-foreground">No tienes invitaciones pendientes.</p>
                    )}
                </div>
            </PopoverContent>
        </Popover>
    )
} 