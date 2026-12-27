import createMiddleware from 'next-intl/middleware'
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { routing } from './i18n/routing'

const handleI18nRouting = createMiddleware(routing)

function isSupportedLocale(segment: string | undefined) {
  return routing.locales.some((locale) => locale === segment)
}

const RESERVED_SUBDOMAINS = new Set([
  'www',
  'admin',
  'api',
  'painter',
  'painter-dev',
  'painter-staging',
  'painter-api',
])

const APP_ROOT_HOSTS = new Set([
  'painter.yowyob.com',
  'www.painter.yowyob.com',
  'painter-dev.yowyob.com',
  'www.painter-dev.yowyob.com',
])

function normalizeHost(raw: string | undefined): string {
  if (!raw) return ''
  return raw
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .split('/')[0]
    .split(':')[0]
}

function getAppHostname(): string {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL
  if (!appUrl) return ''
  try {
    return new URL(appUrl).hostname.toLowerCase()
  } catch {
    return normalizeHost(appUrl)
  }
}

function getSubdomainBaseDomain(hostname: string): string | null {
  if (!hostname || hostname === 'localhost' || hostname.endsWith('.localhost')) return null

  // Hôtes Vercel / previews : pas de multi-tenant par sous-domaine
  if (hostname.endsWith('.vercel.app')) return null

  // Ne jamais interpréter l'hôte racine de l'application comme un sous-domaine artiste
  const appHost = getAppHostname()
  if (APP_ROOT_HOSTS.has(hostname) || (appHost && hostname === appHost)) {
    return null
  }

  const configuredBase = normalizeHost(process.env.NEXT_PUBLIC_BASE_DOMAIN)
  // "yowyob.com" est le domaine racine de toute la plateforme YowYob (ex: painter-dev.yowyob.com),
  // jamais un domaine dédié aux sous-domaines artistes YowPainter.
  if (!configuredBase || configuredBase.includes('localhost') || configuredBase === 'yowyob.com') {
    return null
  }

  if (hostname === configuredBase || !hostname.endsWith(`.${configuredBase}`)) {
    return null
  }

  return configuredBase
}

/**
 * Next.js 16 Proxy — routage i18n + sous-domaines artistes (prod uniquement).
 */
export function proxy(request: NextRequest) {
  const url = request.nextUrl
  const hostname = normalizeHost(request.headers.get('host') || '')

  const baseDomain = getSubdomainBaseDomain(hostname)
  if (!baseDomain) {
    return handleI18nRouting(request)
  }

  const slug = hostname.replace(`.${baseDomain}`, '')

  if (!slug || slug.includes('.') || RESERVED_SUBDOMAINS.has(slug)) {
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
    new URL(
      `/${locale}/${slug}${path}${searchParams.length > 0 ? `?${searchParams}` : ''}`,
      request.url,
    ),
  )
}

export const config = {
  matcher: ['/((?!api|trpc|_next|_vercel|.*\\..*).*)'],
}
