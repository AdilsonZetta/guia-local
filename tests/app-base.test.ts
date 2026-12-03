import assert from 'node:assert/strict'
import { createContext, runInContext } from 'node:vm'
import { describe, it } from 'node:test'
import {
  appBaseHref,
  legacyPrefixRedirect,
  publicAbsoluteUrl,
  routerBasename,
  stripAppBase,
} from '../src/lib/app-base.js'
import {
  compileAppBaseRuntime,
  rewriteRelativeAssetTags,
} from '../scripts/rewrite-asset-urls.ts'

describe('appBaseHref', () => {
  it('serves the custom domain at the root, including deep links', () => {
    assert.equal(appBaseHref('uixi.com.br', '/'), '/')
    assert.equal(appBaseHref('uixi.com.br', '/empresa/padaria'), '/')
    assert.equal(appBaseHref('www.uixi.com.br', '/busca'), '/')
  })

  it('keeps the project prefix on github.io even for a deep link', () => {
    assert.equal(appBaseHref('adilsonzetta.github.io', '/guia-local/'), '/guia-local/')
    assert.equal(
      appBaseHref('adilsonzetta.github.io', '/guia-local/empresa/padaria'),
      '/guia-local/',
    )
  })

  it('uses the project prefix on localhost only when the dev server mounted it there', () => {
    assert.equal(appBaseHref('localhost', '/guia-local/busca'), '/guia-local/')
    assert.equal(appBaseHref('127.0.0.1', '/'), '/')
    assert.equal(appBaseHref('127.0.0.1', '/empresa/padaria'), '/')
  })
})

describe('routerBasename', () => {
  it('matches the directory the host is serving', () => {
    assert.equal(routerBasename('uixi.com.br', '/empresa/padaria'), '/')
    assert.equal(routerBasename('adilsonzetta.github.io', '/guia-local/busca'), '/guia-local')
    assert.equal(routerBasename('localhost', '/guia-local/'), '/guia-local')
  })
})

describe('publicAbsoluteUrl', () => {
  it('builds share and auth links on the current host', () => {
    assert.equal(
      publicAbsoluteUrl('https://uixi.com.br', 'uixi.com.br', '/empresa/acme', '/empresa/acme'),
      'https://uixi.com.br/empresa/acme',
    )
    assert.equal(
      publicAbsoluteUrl(
        'https://adilsonzetta.github.io',
        'adilsonzetta.github.io',
        '/guia-local/empresa/acme',
        '/entrar?next=%2Fempresa%2Facme',
      ),
      'https://adilsonzetta.github.io/guia-local/entrar?next=%2Fempresa%2Facme',
    )
  })
})

describe('stripAppBase', () => {
  it('strips only the project prefix', () => {
    assert.equal(stripAppBase('/guia-local/empresa/acme?src=1'), '/empresa/acme?src=1')
    assert.equal(stripAppBase('/guia-local'), '/')
    assert.equal(stripAppBase('/empresa/acme'), '/empresa/acme')
    assert.equal(stripAppBase('/guia-local-extra'), '/guia-local-extra')
  })
})

describe('legacyPrefixRedirect', () => {
  it('moves a project path opened on the apex to the root', () => {
    assert.equal(
      legacyPrefixRedirect(new URL('https://uixi.com.br/guia-local/empresa/acme?src=1#fotos')),
      '/empresa/acme?src=1#fotos',
    )
    assert.equal(legacyPrefixRedirect(new URL('https://www.uixi.com.br/guia-local')), '/')
    assert.equal(legacyPrefixRedirect(new URL('https://www.uixi.com.br/guia-local/')), '/')
  })

  it('leaves github.io and real routes alone', () => {
    assert.equal(
      legacyPrefixRedirect(new URL('https://adilsonzetta.github.io/guia-local/empresa/acme')),
      null,
    )
    assert.equal(legacyPrefixRedirect(new URL('https://uixi.com.br/empresa/guia-local')), null)
  })
})

describe('service worker directory', () => {
  it('follows the script URL, which GitHub Pages mounts at a different prefix per host', () => {
    assert.equal(new URL('./', 'https://uixi.com.br/sw.js').pathname, '/')
    assert.equal(
      new URL('./', 'https://adilsonzetta.github.io/guia-local/sw.js').pathname,
      '/guia-local/',
    )
  })
})

const SAMPLE_HTML = `<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" href="./favicon.svg" />
    <link rel="manifest" href="./manifest.webmanifest" />
    <title>Uixi</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" crossorigin src="./assets/index-abc.js"></script>
  </body>
</html>`

function boot(href: string, html = rewriteRelativeAssetTags(SAMPLE_HTML, compileAppBaseRuntime())) {
  const script = html.match(/<script data-uixi-asset-base>([\s\S]*?)<\/script>/)?.[1]
  assert.ok(script, 'boot script missing')
  const url = new URL(href)
  let written = ''
  let replaced: string | null = null
  const sandbox = {
    location: {
      href: url.href,
      hostname: url.hostname,
      pathname: url.pathname,
      search: url.search,
      hash: url.hash,
      replace(next: string) {
        replaced = next
      },
    },
    document: {
      write(chunk: string) {
        written += chunk
      },
    },
    URL,
  }
  runInContext(script, createContext(sandbox))
  return { written, replaced, html }
}

describe('rewriteRelativeAssetTags', () => {
  it('points a deep link on the apex at /assets, not /empresa/assets', () => {
    const { written, replaced, html } = boot('https://uixi.com.br/empresa/padaria')
    assert.equal(replaced, null)
    assert.match(written, /src="\/assets\/index-abc\.js"/)
    assert.match(written, /href="\/favicon\.svg"/)
    assert.match(written, /href="\/manifest\.webmanifest"/)
    assert.doesNotMatch(html, /(?:src|href)="\.\//)
  })

  it('points a deep link on github.io at /guia-local/assets', () => {
    const { written } = boot('https://adilsonzetta.github.io/guia-local/empresa/padaria?src=1')
    assert.match(written, /src="\/guia-local\/assets\/index-abc\.js"/)
    assert.match(written, /href="\/guia-local\/manifest\.webmanifest"/)
  })

  it('redirects /guia-local on the apex before writing asset tags', () => {
    const { written, replaced } = boot('https://www.uixi.com.br/guia-local/empresa/padaria#mapa')
    assert.equal(replaced, '/empresa/padaria#mapa')
    assert.equal(written, '')
  })

  it('keeps dev HTML with absolute base paths untouched', () => {
    const dev = SAMPLE_HTML.replaceAll('"./', '"/guia-local/')
    assert.equal(rewriteRelativeAssetTags(dev, compileAppBaseRuntime()), dev)
  })
})
