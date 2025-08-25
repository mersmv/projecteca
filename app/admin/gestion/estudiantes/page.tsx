"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { MoreHorizontal, Plus, Search, UserPlus } from "lucide-react"
import DashboardLayout from "@/components/dashboard-layout"
import Image from "next/image"

// Datos de ejemplo
const estudiantes = [
  {
    id: 1,
    nombre: "Ana García",
    email: "ana.garcia@universidad.es",
    asignaturas: ["Diseño Gráfico", "Interfaces de Usuario"],
    proyectos: 3,
    estado: "Activo",
    avatar: "/placeholder.svg?height=40&width=40",
  },
  {
    id: 2,
    nombre: "Carlos Rodríguez",
    email: "carlos.rodriguez@universidad.es",
    asignaturas: ["Programación Web", "Bases de Datos", "Desarrollo Móvil"],
    proyectos: 5,
    estado: "Activo",
    avatar: "/placeholder.svg?height=40&width=40",
  },
  {
    id: 3,
    nombre: "Laura Martínez",
    email: "laura.martinez@universidad.es",
    asignaturas: ["Diseño Gráfico", "Programación Web"],
    proyectos: 2,
    estado: "Activo",
    avatar: "/placeholder.svg?height=40&width=40",
  },
  {
    id: 4,
    nombre: "Miguel Sánchez",
    email: "miguel.sanchez@universidad.es",
    asignaturas: ["Bases de Datos", "Desarrollo Móvil"],
    proyectos: 4,
    estado: "Inactivo",
    avatar: "/placeholder.svg?height=40&width=40",
  },
  {
    id: 5,
    nombre: "Sofía López",
    email: "sofia.lopez@universidad.es",
    asignaturas: ["Interfaces de Usuario", "Diseño Gráfico"],
    proyectos: 3,
    estado: "Activo",
    avatar: "/placeholder.svg?height=40&width=40",
  },
]

const asignaturas = [
  { id: 1, nombre: "Diseño Gráfico" },
  { id: 2, nombre: "Programación Web" },
  { id: 3, nombre: "Bases de Datos" },
  { id: 4, nombre: "Interfaces de Usuario" },
  { id: 5, nombre: "Desarrollo Móvil" },
]

export default function GestionEstudiantesPage() {
  const [searchEstudiante, setSearchEstudiante] = useState("")
  const [selectedEstudiantes, setSelectedEstudiantes] = useState<number[]>([])

  // Filtrar estudiantes
  const filteredEstudiantes = estudiantes.filter(
    (estudiante) =>
      estudiante.nombre.toLowerCase().includes(searchEstudiante.toLowerCase()) ||
      estudiante.email.toLowerCase().includes(searchEstudiante.toLowerCase()),
  )

  // Manejar selección de estudiantes
  const toggleEstudiante = (id: number) => {
    setSelectedEstudiantes((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]))
  }

  // Seleccionar/deseleccionar todos
  const toggleAll = () => {
    if (selectedEstudiantes.length === filteredEstudiantes.length) {
      setSelectedEstudiantes([])
    } else {
      setSelectedEstudiantes(filteredEstudiantes.map((e) => e.id))
    }
  }

  return (
    <DashboardLayout>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold">Gestión de Estudiantes</h1>
      </div>

      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-4">
          <div className="relative w-full max-w-sm">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Buscar estudiantes..."
              className="pl-8"
              value={searchEstudiante}
              onChange={(e) => setSearchEstudiante(e.target.value)}
            />
          </div>
          {selectedEstudiantes.length > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">{selectedEstudiantes.length} seleccionados</span>
              <Button variant="outline" size="sm">
                Asignar a asignatura
              </Button>
              <Button variant="outline" size="sm" className="text-red-600">
                Eliminar seleccionados
              </Button>
            </div>
          )}
        </div>
        <div className="flex gap-2">
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline">
                <UserPlus className="mr-2 h-4 w-4" />
                Importar Estudiantes
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
              <DialogHeader>
                <DialogTitle>Importar Estudiantes</DialogTitle>
                <DialogDescription>Sube un archivo CSV o Excel con la lista de estudiantes.</DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="border-2 border-dashed rounded-lg p-6 text-center">
                  <div className="flex flex-col items-center justify-center gap-2">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="24"
                      height="24"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="text-muted-foreground"
                    >
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                      <polyline points="17 8 12 3 7 8"></polyline>
                      <line x1="12" y1="3" x2="12" y2="15"></line>
                    </svg>
                    <p className="text-sm text-muted-foreground">
                      Arrastra y suelta un archivo CSV o Excel aquí, o haz clic para seleccionar
                    </p>
                    <Button variant="outline" size="sm">
                      Seleccionar archivo
                    </Button>
                  </div>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">
                    El archivo debe contener las siguientes columnas: Nombre, Email, Asignaturas
                  </p>
                </div>
              </div>
              <DialogFooter>
                <Button type="submit">Importar</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
          <Dialog>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Nuevo Estudiante
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
              <DialogHeader>
                <DialogTitle>Añadir Nuevo Estudiante</DialogTitle>
                <DialogDescription>Completa los detalles para añadir un nuevo estudiante.</DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="nombre" className="text-right">
                    Nombre
                  </Label>
                  <Input id="nombre" placeholder="Nombre completo" className="col-span-3" />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="email" className="text-right">
                    Email
                  </Label>
                  <Input id="email" type="email" placeholder="correo@universidad.es" className="col-span-3" />
                </div>
                <div className="grid grid-cols-4 items-start gap-4">
                  <Label htmlFor="asignaturas" className="text-right pt-2">
                    Asignaturas
                  </Label>
                  <div className="col-span-3 space-y-2">
                    {asignaturas.map((asignatura) => (
                      <div key={asignatura.id} className="flex items-center space-x-2">
                        <Checkbox id={`asignatura-${asignatura.id}`} />
                        <label
                          htmlFor={`asignatura-${asignatura.id}`}
                          className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                        >
                          {asignatura.nombre}
                        </label>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button type="submit">Guardar Estudiante</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-12">
                <Checkbox
                  checked={filteredEstudiantes.length > 0 && selectedEstudiantes.length === filteredEstudiantes.length}
                  onCheckedChange={toggleAll}
                  aria-label="Seleccionar todos"
                />
              </TableHead>
              <TableHead>Estudiante</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Asignaturas</TableHead>
              <TableHead className="text-center">Proyectos</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredEstudiantes.map((estudiante) => (
              <TableRow key={estudiante.id}>
                <TableCell>
                  <Checkbox
                    checked={selectedEstudiantes.includes(estudiante.id)}
                    onCheckedChange={() => toggleEstudiante(estudiante.id)}
                    aria-label={`Seleccionar ${estudiante.nombre}`}
                  />
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <Image
                      src={estudiante.avatar || "/placeholder.svg"}
                      alt={estudiante.nombre}
                      width={32}
                      height={32}
                      className="rounded-full"
                    />
                    <span className="font-medium">{estudiante.nombre}</span>
                  </div>
                </TableCell>
                <TableCell>{estudiante.email}</TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-1">
                    {estudiante.asignaturas.map((asignatura, index) => (
                      <Badge key={index} variant="outline" className="text-xs">
                        {asignatura}
                      </Badge>
                    ))}
                  </div>
                </TableCell>
                <TableCell className="text-center">{estudiante.proyectos}</TableCell>
                <TableCell>
                  <Badge variant={estudiante.estado === "Activo" ? "default" : "secondary"}>{estudiante.estado}</Badge>
                </TableCell>
                <TableCell className="text-right">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" className="h-8 w-8 p-0">
                        <span className="sr-only">Abrir menú</span>
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuLabel>Acciones</DropdownMenuLabel>
                      <DropdownMenuItem>Ver perfil</DropdownMenuItem>
                      <DropdownMenuItem>Editar estudiante</DropdownMenuItem>
                      <DropdownMenuItem>Gestionar asignaturas</DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem className="text-red-600">Eliminar estudiante</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </DashboardLayout>
  )
}
