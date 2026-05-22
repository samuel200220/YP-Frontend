import createMiddleware from 'next-intl/middleware'
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { routing } from './i18n/routing'

const handleI18nRouting = createMiddleware(routing)

function isSupportedLocale(segment: string | undefined) {
  return routing.locales.some((locale) => locale === segment)
}

/**
 * Next.js 16 Proxy - Replaces the deprecated middleware convention.
 * Acts as a network boundary for URL rewrites and multi-tenancy.
 */
export function proxy(request: NextRequest) {
  const url = request.nextUrl
  const hostname = request.headers.get('host') || ''

  // 1. Détecter si on est sur un sous-domaine (ex: marie.localhost:3000)
  const baseDomain = process.env.NEXT_PUBLIC_BASE_DOMAIN || 'localhost:3000'
  
  if (hostname === baseDomain) {
    return handleI18nRouting(request)
  }

  if (hostname.endsWith(`.${baseDomain}`)) {
    const slug = hostname.replace(`.${baseDomain}`, '')
    
    if (slug === 'www' || slug === 'admin') {
      return handleI18nRouting(request)
    }

    const segments = url.pathname.split('/').filter(Boolean)
    const locale = segments[0]

    if (!isSupportedLocale(locale)) {
      return handleI18nRouting(request)
    }

    const searchParams = url.searchParams.toString()
    const pathWithoutLocale = segments.slice(1).join('/')
    const path = pathWithoutLocale.length > 0 ? `/${pathWithoutLocale}` : ''
    
    if (segments[1] === slug) {
        return NextResponse.next()
    }

    return NextResponse.rewrite(
      new URL(`/${locale}/${slug}${path}${searchParams.length > 0 ? `?${searchParams}` : ''}`, request.url)
    )
  }

  return handleI18nRouting(request)
}

export const config = {
  matcher: [
    '/((?!api|trpc|_next|_vercel|.*\\..*).*)',
  ],
}
