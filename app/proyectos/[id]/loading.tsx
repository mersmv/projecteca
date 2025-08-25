import { Skeleton } from "@/components/ui/skeleton"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import DashboardLayout from "@/components/dashboard-layout"

export default function ProjectDetailLoading() {
    return (
        <DashboardLayout>
            <div className="space-y-6">
                {/* Header skeleton */}
                <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                        <Skeleton className="h-9 w-20" /> {/* Botón volver */}
                        <div>
                            <Skeleton className="h-8 w-64 mb-2" /> {/* Título */}
                            <Skeleton className="h-4 w-32" /> {/* Asignatura */}
                        </div>
                    </div>
                    <div className="flex items-center space-x-2">
                        <Skeleton className="h-8 w-24" /> {/* Badge estado */}
                        <Skeleton className="h-9 w-32" /> {/* Botón estado */}
                    </div>
                </div>

                {/* Detalles del proyecto skeleton */}
                <Card>
                    <CardHeader>
                        <Skeleton className="h-6 w-48" /> {/* Título card */}
                        <Skeleton className="h-4 w-full max-w-md" /> {/* Descripción */}
                    </CardHeader>
                    <CardContent>
                        {/* Portada skeleton */}
                        <div className="mb-6">
                            <Skeleton className="h-48 w-full rounded-lg" />
                        </div>

                        {/* Info adicional */}
                        <div className="space-y-2">
                            <Skeleton className="h-4 w-48" />
                            <Skeleton className="h-4 w-36" />
                        </div>
                    </CardContent>
                </Card>

                {/* Colaboradores skeleton */}
                <Card>
                    <CardHeader>
                        <Skeleton className="h-6 w-32" />
                        <Skeleton className="h-4 w-64" />
                    </CardHeader>
                    <CardContent>
                        <div className="flex gap-2 mb-4">
                            <Skeleton className="h-10 flex-1" />
                            <Skeleton className="h-10 w-20" />
                        </div>
                    </CardContent>
                </Card>

                {/* Tabs skeleton */}
                <Card>
                    <CardHeader>
                        <div className="flex space-x-4">
                            <Skeleton className="h-10 w-32" />
                            <Skeleton className="h-10 w-32" />
                            <Skeleton className="h-10 w-32" />
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                            {[...Array(6)].map((_, i) => (
                                <Skeleton key={i} className="h-48 w-full rounded-lg" />
                            ))}
                        </div>
                    </CardContent>
                </Card>

                {/* Zona de subida skeleton */}
                <Card>
                    <CardContent className="p-8">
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

