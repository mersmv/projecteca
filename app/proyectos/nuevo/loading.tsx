import { Skeleton } from "@/components/ui/skeleton"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import DashboardLayout from "@/components/dashboard-layout"

export default function NewProjectLoading() {
    return (
        <DashboardLayout>
            <div className="max-w-4xl mx-auto space-y-6">
                {/* Header */}
                <div className="text-center">
                    <Skeleton className="h-8 w-48 mx-auto mb-2" />
                    <Skeleton className="h-4 w-64 mx-auto" />
                </div>

                {/* Formulario de información básica */}
                <Card>
                    <CardHeader>
                        <Skeleton className="h-6 w-40" />
                        <Skeleton className="h-4 w-56" />
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div>
                            <Skeleton className="h-4 w-20 mb-2" />
                            <Skeleton className="h-10 w-full" />
                        </div>
                        <div>
                            <Skeleton className="h-4 w-32 mb-2" />
                            <Skeleton className="h-10 w-full" />
                        </div>
                        <div>
                            <Skeleton className="h-4 w-28 mb-2" />
                            <Skeleton className="h-24 w-full" />
                        </div>
                    </CardContent>
                </Card>

                {/* Portada del proyecto */}
                <Card>
                    <CardHeader>
                        <Skeleton className="h-6 w-40" />
                        <Skeleton className="h-4 w-72" />
                    </CardHeader>
                    <CardContent>
                        <Skeleton className="h-32 w-full rounded-lg" />
                    </CardContent>
                </Card>

                {/* Botones de acción */}
                <div className="flex gap-3 pt-4">
                    <Skeleton className="h-10 flex-1" />
                    <Skeleton className="h-10 flex-1" />
                </div>

                {/* Zona de subida de archivos (cuando esté disponible) */}
                <Card>
                    <CardHeader>
                        <Skeleton className="h-6 w-40" />
                        <Skeleton className="h-4 w-80" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-center space-y-4">
                            <Skeleton className="h-16 w-16 rounded-full mx-auto" />
                            <Skeleton className="h-6 w-48 mx-auto" />
                            <Skeleton className="h-4 w-64 mx-auto" />
                            <Skeleton className="h-24 w-full rounded-lg" />
                        </div>
                    </CardContent>
                </Card>
            </div>
        </DashboardLayout>
    )
}

