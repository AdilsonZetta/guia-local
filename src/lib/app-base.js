const PROJECT_PREFIX = '/guia-local'

const CUSTOM_HOSTS = new Set(['uixi.com.br', 'www.uixi.com.br'])

/** Directory prefix with a trailing slash: `/` on the custom domain, `/guia-local/` on the project site. */
export function appBaseHref(hostname, pathname) {
  if (CUSTOM_HOSTS.has(hostname)) return '/'
  if (hostname.endsWith('.github.io')) return `${PROJECT_PREFIX}/`
  if (pathname === PROJECT_PREFIX || pathname.startsWith(`${PROJECT_PREFIX}/`)) {
    return `${PROJECT_PREFIX}/`
  }
  return '/'
}

/** React Router basename. `/` at the custom-domain root, `/guia-local` on the project site. */
export function routerBasename(hostname, pathname) {
  return appBaseHref(hostname, pathname) === '/' ? '/' : PROJECT_PREFIX
}

/** Absolute URL for a router path (`/empresa/x`) on the host that is actually serving the app. */
export function publicAbsoluteUrl(origin, hostname, pathname, path) {
  const prefix = routerBasename(hostname, pathname)
  const root = prefix === '/' ? '' : prefix
  const suffix = path.startsWith('/') ? path : `/${path}`
  return `${origin}${root}${suffix}`
}

/**
 * Turn a stored or copied path into a router path.
 * Older links include the project prefix; on the custom domain that prefix is not part of the route.
 */
export function stripAppBase(value) {
  if (value === PROJECT_PREFIX) return '/'
  if (
    value.startsWith(`${PROJECT_PREFIX}/`) ||
    value.startsWith(`${PROJECT_PREFIX}?`) ||
    value.startsWith(`${PROJECT_PREFIX}#`)
  ) {
    return value.slice(PROJECT_PREFIX.length) || '/'
  }
  return value || '/'
}

/**
 * `https://uixi.com.br/guia-local/empresa/x` is the project path pasted onto the apex.
 * Send it to `https://uixi.com.br/empresa/x` before assets load. github.io keeps the prefix.
 */
export function legacyPrefixRedirect(url) {
  if (!CUSTOM_HOSTS.has(url.hostname)) return null
  const path = url.pathname
  if (path !== PROJECT_PREFIX && !path.startsWith(`${PROJECT_PREFIX}/`)) return null
  const stripped = path.slice(PROJECT_PREFIX.length) || '/'
  return `${stripped}${url.search}${url.hash}`
}
