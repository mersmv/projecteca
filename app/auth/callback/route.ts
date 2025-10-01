import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs'
import { cookies } from 'next/headers'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
    const requestUrl = new URL(request.url)
    const code = requestUrl.searchParams.get('code')

    if (code) {
        const cookieStore = cookies()
        const supabase = createRouteHandlerClient({ cookies: () => cookieStore })

        try {
            const { error } = await supabase.auth.exchangeCodeForSession(code)

            if (error) {
                console.error('Error exchanging code for session:', error)
                return NextResponse.redirect(`${requestUrl.origin}/login?error=confirmation_failed&message=${encodeURIComponent('Error confirmando tu email. Por favor intenta de nuevo.')}`)
            }

            // Confirmación exitosa, redirigir al dashboard
            return NextResponse.redirect(`${requestUrl.origin}/dashboard?success=email_confirmed`)
        } catch (error) {
            console.error('Unexpected error during email confirmation:', error)
            return NextResponse.redirect(`${requestUrl.origin}/login?error=confirmation_failed&message=${encodeURIComponent('Error inesperado confirmando tu email.')}`)
        }
    } else {
        // No code provided, redirect to login with error
        return NextResponse.redirect(`${requestUrl.origin}/login?error=no_code&message=${encodeURIComponent('Enlace de confirmación inválido.')}`)
    }
}

