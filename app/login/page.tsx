"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { createClient } from "@/lib/supabase"
import { Eye, EyeOff, BookOpen, CheckCircle2, XCircle } from "lucide-react"
import Link from "next/link"

// Tipos para validación
interface FieldValidation {
  isValid: boolean;
  message: string;
  touched: boolean;
}

type FieldName = 'email' | 'password' | 'confirmPassword' | 'fullName';

// Validación específica para diferentes campos
const validateField = (field: string, value: string, confirmPassword?: string) => {
  switch (field) {
    case 'email':
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      if (!value) return { isValid: false, message: 'El email es requerido' }
      if (!emailRegex.test(value)) return { isValid: false, message: 'Formato de email inválido' }
      return { isValid: true, message: '' }

    case 'password':
      if (!value) return { isValid: false, message: 'La contraseña es requerida' }
      if (value.length < 6) return { isValid: false, message: 'Mínimo 6 caracteres' }
      if (!/(?=.*[a-z])/.test(value)) return { isValid: false, message: 'Debe contener al menos una minúscula' }
      if (!/(?=.*[A-Z])/.test(value)) return { isValid: false, message: 'Debe contener al menos una mayúscula' }
      if (!/(?=.*\d)/.test(value)) return { isValid: false, message: 'Debe contener al menos un número' }
      return { isValid: true, message: 'Contraseña segura' }

    case 'confirmPassword':
      if (!value) return { isValid: false, message: 'Confirma tu contraseña' }
      if (value !== confirmPassword) return { isValid: false, message: 'Las contraseñas no coinciden' }
      return { isValid: true, message: 'Las contraseñas coinciden' }

    case 'fullName':
      if (!value) return { isValid: false, message: 'El nombre completo es requerido' }
      if (value.length < 2) return { isValid: false, message: 'Mínimo 2 caracteres' }
      if (!/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/.test(value)) return { isValid: false, message: 'Solo letras y espacios' }
      return { isValid: true, message: '' }

    default:
      return { isValid: true, message: '' }
  }
}

export default function LoginPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")

  // Estados para login
  const [loginData, setLoginData] = useState({
    email: "",
    password: "",
  })

  // Estados para registro con validación
  const [registerData, setRegisterData] = useState({
    email: "",
    password: "",
    confirmPassword: "",
    fullName: "",
  })

  // Estados de validación
  const [fieldValidation, setFieldValidation] = useState<Record<FieldName, FieldValidation>>({
    email: { isValid: true, message: '', touched: false },
    password: { isValid: true, message: '', touched: false },
    confirmPassword: { isValid: true, message: '', touched: false },
    fullName: { isValid: true, message: '', touched: false }
  })

  // Función para validar campo en tiempo real
  const validateFieldRealTime = (field: string, value: string) => {
    const validation = validateField(field, value, field === 'confirmPassword' ? registerData.password : undefined)
    setFieldValidation(prev => ({
      ...prev,
      [field]: { ...validation, touched: true }
    }))
  }

  // Verificar si el formulario de registro es válido
  const isRegisterFormValid = () => {
    return Object.values(fieldValidation).every(field => field.isValid) &&
      registerData.email && registerData.password && registerData.confirmPassword && registerData.fullName
  }

  // Manejar mensajes de confirmación de email y errores desde URL
  useEffect(() => {
    const errorParam = searchParams.get('error')
    const messageParam = searchParams.get('message')
    const successParam = searchParams.get('success')

    if (errorParam) {
      if (errorParam === 'confirmation_failed') {
        setError(messageParam || 'Error confirmando tu email. Por favor intenta de nuevo.')
      } else if (errorParam === 'no_code') {
        setError('Enlace de confirmación inválido. Por favor intenta registrarte de nuevo.')
      }
    }

    if (successParam === 'email_confirmed') {
      setSuccess('¡Email confirmado exitosamente! Ya puedes iniciar sesión.')
    }
  }, [searchParams])

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError("")

    try {
      const supabase = createClient()

      const { data, error } = await supabase.auth.signInWithPassword({
        email: loginData.email,
        password: loginData.password,
      })

      if (error) {
        console.error("❌ Login error:", error)

        // Mensajes de error específicos
        if (error.message.includes('Invalid login credentials')) {
          setError('Credenciales incorrectas. Verifica tu email y contraseña.')
        } else if (error.message.includes('Email not confirmed')) {
          setError('Debes confirmar tu email antes de iniciar sesión. Revisa tu bandeja de entrada.')
        } else if (error.message.includes('Too many requests')) {
          setError('Demasiados intentos fallidos. Espera un momento antes de intentar de nuevo.')
        } else {
          setError('Error al iniciar sesión. Por favor, inténtalo de nuevo.')
        }
        return
      }

      if (data.user) {
        console.log("✅ Login exitoso:", data.user.email)
        setSuccess("¡Login exitoso! Redirigiendo...")

        setTimeout(() => {
          router.push("/dashboard")
        }, 1000)
      }
    } catch (error) {
      console.error("💥 Error general:", error)
      setError("Error inesperado durante el login")
    } finally {
      setLoading(false)
    }
  }

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError("")

    // Validar todos los campos antes de enviar
    const validations = {
      email: validateField('email', registerData.email),
      password: validateField('password', registerData.password),
      confirmPassword: validateField('confirmPassword', registerData.confirmPassword, registerData.password),
      fullName: validateField('fullName', registerData.fullName)
    }

    setFieldValidation(prev => ({
      email: { ...validations.email, touched: true },
      password: { ...validations.password, touched: true },
      confirmPassword: { ...validations.confirmPassword, touched: true },
      fullName: { ...validations.fullName, touched: true }
    }))

    // Si hay errores de validación, no continuar
    if (!Object.values(validations).every(v => v.isValid)) {
      setError("Por favor, corrige los errores en el formulario")
      setLoading(false)
      return
    }

    try {
      const supabase = createClient()

      const { data, error } = await supabase.auth.signUp({
        email: registerData.email,
        password: registerData.password,
        options: {
          data: {
            full_name: registerData.fullName,
          },
        },
      })

      if (error) {
        console.error("❌ Register error:", error)

        // Mensajes de error específicos
        if (error.message.includes('User already registered')) {
          setError('Este email ya está registrado. Puedes iniciar sesión directamente.')
        } else if (error.message.includes('Password should be at least 6 characters')) {
          setError('La contraseña debe tener al menos 6 caracteres.')
        } else if (error.message.includes('Invalid email')) {
          setError('El formato del email no es válido.')
        } else if (error.message.includes('signup_disabled')) {
          setError('El registro está temporalmente deshabilitado.')
        } else {
          setError('Error al crear la cuenta. Por favor, inténtalo de nuevo.')
        }
        return
      }

      if (data.user) {
        console.log("✅ Registro exitoso:", data.user.email)
        setSuccess("¡Registro exitoso! Revisa tu email para confirmar tu cuenta.")

        // Limpiar formulario
        setRegisterData({
          email: "",
          password: "",
          confirmPassword: "",
          fullName: ""
        })
        setFieldValidation({
          email: { isValid: true, message: '', touched: false },
          password: { isValid: true, message: '', touched: false },
          confirmPassword: { isValid: true, message: '', touched: false },
          fullName: { isValid: true, message: '', touched: false }
        })
      }
    } catch (error) {
      console.error("💥 Error general:", error)
      setError("Error inesperado durante el registro")
    } finally {
      setLoading(false)
    }
  }

  // Componente para mostrar validación de campo
  const FieldValidationIcon = ({ field }: { field: FieldName }) => {
    const validation = fieldValidation[field]
    if (!validation.touched) return null

    return validation.isValid ? (
      <CheckCircle2 className="w-4 h-4 text-green-500" />
    ) : (
      <XCircle className="w-4 h-4 text-red-500" />
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center space-x-2 mb-4">
            <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
              <BookOpen className="w-6 h-6 text-white" />
            </div>
            <span className="text-2xl font-bold text-gray-900">ProyecTeca</span>
          </Link>
          <p className="text-gray-600">Accede a tu cuenta o crea una nueva</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Bienvenido</CardTitle>
            <CardDescription>Inicia sesión o regístrate para continuar</CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue={searchParams.get('tab') === 'register' ? 'register' : 'login'} className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="login">Iniciar Sesión</TabsTrigger>
                <TabsTrigger value="register">Registrarse</TabsTrigger>
              </TabsList>

              {/* Mensajes de error/éxito */}
              {error && (
                <Alert className="mt-4 border-red-200 bg-red-50">
                  <XCircle className="h-4 w-4" />
                  <AlertDescription className="text-red-800">{error}</AlertDescription>
                </Alert>
              )}

              {success && (
                <Alert className="mt-4 border-green-200 bg-green-50">
                  <CheckCircle2 className="h-4 w-4" />
                  <AlertDescription className="text-green-800">{success}</AlertDescription>
                </Alert>
              )}

              {/* Tab de Login */}
              <TabsContent value="login" className="space-y-4 mt-4">
                <form onSubmit={handleLogin} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="login-email">Email</Label>
                    <Input
                      id="login-email"
                      type="email"
                      placeholder="tu@email.com"
                      value={loginData.email}
                      onChange={(e) => setLoginData({ ...loginData, email: e.target.value })}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="login-password">Contraseña</Label>
                    <div className="relative">
                      <Input
                        id="login-password"
                        type={showPassword ? "text" : "password"}
                        placeholder="Tu contraseña"
                        value={loginData.password}
                        onChange={(e) => setLoginData({ ...loginData, password: e.target.value })}
                        required
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                        onClick={() => setShowPassword(!showPassword)}
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </Button>
                    </div>
                  </div>

                  <Button type="submit" className="w-full" disabled={loading}>
                    {loading ? "Iniciando sesión..." : "Iniciar Sesión"}
                  </Button>
                </form>
              </TabsContent>

              {/* Tab de Registro */}
              <TabsContent value="register" className="space-y-4 mt-4">
                <form onSubmit={handleRegister} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="register-name">Nombre Completo</Label>
                    <div className="relative">
                      <Input
                        id="register-name"
                        type="text"
                        placeholder="Tu nombre completo"
                        value={registerData.fullName}
                        onChange={(e) => {
                          setRegisterData({ ...registerData, fullName: e.target.value })
                          validateFieldRealTime('fullName', e.target.value)
                        }}
                        className={fieldValidation.fullName.touched && !fieldValidation.fullName.isValid ? 'border-red-500' : ''}
                        required
                      />
                      <div className="absolute right-2 top-1/2 transform -translate-y-1/2">
                        <FieldValidationIcon field="fullName" />
                      </div>
                    </div>
                    {fieldValidation.fullName.touched && fieldValidation.fullName.message && (
                      <p className={`text-xs ${fieldValidation.fullName.isValid ? 'text-green-600' : 'text-red-600'}`}>
                        {fieldValidation.fullName.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="register-email">Email</Label>
                    <div className="relative">
                      <Input
                        id="register-email"
                        type="email"
                        placeholder="tu@email.com"
                        value={registerData.email}
                        onChange={(e) => {
                          setRegisterData({ ...registerData, email: e.target.value })
                          validateFieldRealTime('email', e.target.value)
                        }}
                        className={fieldValidation.email.touched && !fieldValidation.email.isValid ? 'border-red-500' : ''}
                        required
                      />
                      <div className="absolute right-2 top-1/2 transform -translate-y-1/2">
                        <FieldValidationIcon field="email" />
                      </div>
                    </div>
                    {fieldValidation.email.touched && fieldValidation.email.message && (
                      <p className={`text-xs ${fieldValidation.email.isValid ? 'text-green-600' : 'text-red-600'}`}>
                        {fieldValidation.email.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="register-password">Contraseña</Label>
                    <div className="relative">
                      <Input
                        id="register-password"
                        type={showPassword ? "text" : "password"}
                        placeholder="Mínimo 6 caracteres"
                        value={registerData.password}
                        onChange={(e) => {
                          setRegisterData({ ...registerData, password: e.target.value })
                          validateFieldRealTime('password', e.target.value)
                          // Re-validar confirmPassword si ya fue tocado
                          if (fieldValidation.confirmPassword.touched) {
                            validateFieldRealTime('confirmPassword', registerData.confirmPassword)
                          }
                        }}
                        className={fieldValidation.password.touched && !fieldValidation.password.isValid ? 'border-red-500' : ''}
                        required
                      />
                      <div className="absolute right-8 top-1/2 transform -translate-y-1/2">
                        <FieldValidationIcon field="password" />
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                        onClick={() => setShowPassword(!showPassword)}
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </Button>
                    </div>
                    {fieldValidation.password.touched && fieldValidation.password.message && (
                      <p className={`text-xs ${fieldValidation.password.isValid ? 'text-green-600' : 'text-red-600'}`}>
                        {fieldValidation.password.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="register-confirm">Confirmar contraseña</Label>
                    <div className="relative">
                      <Input
                        id="register-confirm"
                        type="password"
                        placeholder="Repite tu contraseña"
                        value={registerData.confirmPassword}
                        onChange={(e) => {
                          setRegisterData({ ...registerData, confirmPassword: e.target.value })
                          validateFieldRealTime('confirmPassword', e.target.value)
                        }}
                        className={fieldValidation.confirmPassword.touched && !fieldValidation.confirmPassword.isValid ? 'border-red-500' : ''}
                        required
                      />
                      <div className="absolute right-2 top-1/2 transform -translate-y-1/2">
                        <FieldValidationIcon field="confirmPassword" />
                      </div>
                    </div>
                    {fieldValidation.confirmPassword.touched && fieldValidation.confirmPassword.message && (
                      <p className={`text-xs ${fieldValidation.confirmPassword.isValid ? 'text-green-600' : 'text-red-600'}`}>
                        {fieldValidation.confirmPassword.message}
                      </p>
                    )}
                  </div>

                  <Button
                    type="submit"
                    className="w-full"
                    disabled={loading || !isRegisterFormValid()}
                  >
                    {loading ? "Creando cuenta..." : "Crear Cuenta"}
                  </Button>
                </form>
              </TabsContent>
            </Tabs>

            <div className="mt-6 text-center">
              <Link href="/" className="text-sm text-blue-600 hover:underline">
                ← Volver al inicio
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
