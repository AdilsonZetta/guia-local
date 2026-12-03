export function appBaseHref(hostname: string, pathname: string): string

export function routerBasename(hostname: string, pathname: string): string

export function publicAbsoluteUrl(
  origin: string,
  hostname: string,
  pathname: string,
  path: string,
): string

export function stripAppBase(value: string): string

export function legacyPrefixRedirect(url: URL): string | null
