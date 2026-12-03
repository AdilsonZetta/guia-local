import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const RELATIVE_TAG =
  /<link\b[^>]*?\s(?:href|src)="\.\/[^"]*"[^>]*>|<script\b[^>]*?\ssrc="\.\/[^"]*"[^>]*>\s*<\/script>/gi

let compiledRuntime: string | null = null

/** Browser copy of src/lib/app-base.js, inlined into index.html before any asset request. */
export function compileAppBaseRuntime(): string {
  if (compiledRuntime) return compiledRuntime
  const sourcePath = fileURLToPath(new URL('../src/lib/app-base.js', import.meta.url))
  compiledRuntime = readFileSync(sourcePath, 'utf8')
    .replace(/\/\*\*[\s\S]*?\*\//g, '')
    .replace(/^export /gm, '')
    .trim()
  return compiledRuntime
}

/**
 * Production HTML from `base: './'` points assets at `./assets/...`, which breaks on
 * `/empresa/:slug` because the browser resolves them against the deep path.
 * Rewrite those tags to absolute URLs chosen from the hostname, while the document is parsing.
 */
export function rewriteRelativeAssetTags(html: string, runtime: string): string {
  if (html.includes('data-uixi-asset-base')) return html
  const tags = html.match(RELATIVE_TAG)
  if (!tags || tags.length === 0) return html

  let stripped = html
  for (const tag of tags) stripped = stripped.replace(tag, '')

  const payload = JSON.stringify(tags).replace(/</g, '\\u003c')
  const boot = `<script data-uixi-asset-base>
(function () {
${runtime}
  var redirect = legacyPrefixRedirect(new URL(location.href))
  if (redirect) {
    location.replace(redirect)
    return
  }
  var base = appBaseHref(location.hostname, location.pathname)
  var tags = ${payload}
  document.write(tags.map(function (tag) {
    return tag.replace(/(href|src)="\\.\\//g, function (_, attr) {
      return attr + '="' + base
    })
  }).join(''))
})()
</script>`

  const charset = /<meta\s+charset=["'][^"']+["']\s*\/?>/i
  if (charset.test(stripped)) {
    return stripped.replace(charset, (tag) => `${tag}\n    ${boot}`)
  }
  return stripped.replace('<head>', `<head>\n    ${boot}`)
}
