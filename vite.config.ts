// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import preact from '@preact/preset-vite'
import { defineConfig, type Plugin } from 'vite'
import { defaultLang } from './shared/i18n/index.ts'
import { LANGUAGES } from './shared/languages.ts'

/** Asks for the two font files every screen needs together with the page, not after the styles. */
const preloadFonts = (): Plugin => ({
  name: 'preload-fonts',
  transformIndexHtml: {
    order: 'post',
    handler: (_, ctx) => Object.keys(ctx.bundle ?? {}).filter((f) => /nunito-(cyrillic|latin)-wght-normal.*\.woff2$/.test(f))
      .map((f) => ({ tag: 'link', injectTo: 'head-prepend' as const, attrs: { rel: 'preload', as: 'font', type: 'font/woff2', href: `/${f}`, crossorigin: '' } })),
  },
})

/**
 * Each interface language is a file of its own. A short script in the page finds out which one will
 * be needed, from the last visit or from what Telegram says, and asks for it at once: otherwise it
 * would wait until the program has arrived. The server allows this script by its hash.
 */
const preloadTexts = (): Plugin => ({
  name: 'preload-texts',
  transformIndexHtml: {
    order: 'post',
    handler: (_, ctx) => {
      const chunks = Object.values(ctx.bundle ?? {}).flatMap((c) => (c.type === 'chunk' ? [c] : []))
      const texts = chunks.flatMap((c) => { const m = /[\\/]locales[\\/](\w+)[\\/]index\.ts$/.exec(c.facadeModuleId ?? ''); return m ? [[m[1]!, c] as const] : [] })
      const files = Object.fromEntries(texts.map(([lang, c]) => [lang, `/${c.fileName}`]))
      // Small parts that all languages share would otherwise be noticed only when the texts have arrived.
      const entry = chunks.find((c) => c.isEntry)
      const shared = [...new Set(texts.flatMap(([, c]) => c.imports))].filter((f) => f !== entry?.fileName)
      // Languages the app does not speak, and the one their speakers get instead.
      const others = Object.fromEntries([...LANGUAGES.map((l) => l.code), 'ky', 'tg'].filter((c) => !files[c] && defaultLang(c) !== 'en').map((c) => [c, defaultLang(c)]))
      const run = (f: Record<string, string>, o: Record<string, string>) => {
        (window as unknown as { texts: unknown }).texts = f
        let l: string | null = null
        try { l = localStorage.getItem('lang') } catch { /* private mode */ }
        if (!l || !f[l]) {
          let hash = location.hash
          try { hash = decodeURIComponent(decodeURIComponent(hash)) } catch { /* not from Telegram */ }
          l = ((/"language_code":"(\w+)/.exec(hash) ?? /[?&]lang=(\w+)/.exec(location.search) ?? [])[1] ?? navigator.language).toLowerCase().split(/[-_]/)[0]!
          l = f[l] ? l : o[l] ?? 'en'
        }
        const link = document.createElement('link')
        link.rel = 'modulepreload'
        link.href = f[l]!
        document.head.append(link)
      }
      return [...shared.map((f) => ({ tag: 'link', injectTo: 'head-prepend' as const, attrs: { rel: 'modulepreload', crossorigin: '', href: `/${f}` } })), { tag: 'script', injectTo: 'head-prepend' as const, children: `(${run.toString()})(${JSON.stringify(files)},${JSON.stringify(others)})` }]
    },
  },
})

export default defineConfig({
  root: 'client',
  plugins: [preact(), preloadFonts(), preloadTexts()],
  build: { outDir: '../dist', emptyOutDir: true, target: 'es2021', chunkSizeWarningLimit: 900 },
})
