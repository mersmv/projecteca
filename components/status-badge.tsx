"use client"

import { Badge } from "@/components/ui/badge"

export default function StatusBadge({ status }: { status: string }) {
    if (status === "completed") {
        return <Badge className="bg-green-100 text-green-800">Completado</Badge>
    }
    if (status === "in_progress") {
        return <Badge className="bg-yellow-100 text-yellow-800">En Progreso</Badge>
    }
    return <Badge className="bg-gray-100 text-gray-800">Borrador</Badge>
} 