import { Skeleton } from "@/components/ui/skeleton"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import DashboardLayout from "@/components/dashboard-layout"

export default function ProjectsLoading() {
  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <Skeleton className="h-8 w-48 mb-2" />
            <Skeleton className="h-4 w-64" />
          </div>
          <Skeleton className="h-10 w-32" />
        </div>

        {/* Filtros de búsqueda */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1">
                <Skeleton className="h-10 w-full" />
              </div>
              <Skeleton className="h-10 w-full sm:w-[200px]" />
            </div>
          </CardContent>
        </Card>

        {/* Contador de proyectos */}
        <div className="flex items-center justify-between">
          <Skeleton className="h-4 w-48" />
        </div>

        {/* Lista de proyectos skeleton */}
        <div className="grid gap-4">
          {[...Array(5)].map((_, i) => (
            <Card key={i} className="hover:shadow-md transition-shadow">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="space-y-1 flex-1">
                    <div className="flex items-center gap-3">
                      <Skeleton className="h-6 w-64" /> {/* Título */}
                      <Skeleton className="h-5 w-20" /> {/* Badge */}
                    </div>
                    <Skeleton className="h-4 w-48" /> {/* Asignatura */}
                    <Skeleton className="h-3 w-80" /> {/* Fechas y autor */}
                  </div>
                  <Skeleton className="h-6 w-24" /> {/* Estado badge */}
                </div>
              </CardHeader>
              <CardContent>
                <Skeleton className="h-4 w-full mb-2" /> {/* Descripción línea 1 */}
                <Skeleton className="h-4 w-3/4 mb-4" /> {/* Descripción línea 2 */}
                <div className="flex gap-2">
                  <Skeleton className="h-9 w-28" /> {/* Botón ver */}
                  <Skeleton className="h-9 w-20" /> {/* Botón editar */}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </DashboardLayout>
  )
}