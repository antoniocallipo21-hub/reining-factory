// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import vercel from '@astrojs/vercel';
import rehypeWrapTables from './src/lib/rehype-wrap-tables.mjs';

// https://astro.build/config
export default defineConfig({
  site: 'https://www.reiningfactory.com',
  adapter: vercel(),
trailingSlash: 'never',
  markdown: {
    rehypePlugins: [rehypeWrapTables],
  },
  redirects: {
    '/reining.html': '/it/reining',
    '/reining': '/it/reining',
  },
  integrations: [sitemap({
    filter: (page) => {
      const path = new URL(page).pathname.replace(/\/$/, '');
      if (path === '' || path.includes('/start') || path.includes('_template')) return false;
      // /stalloni/<slug> without language only redirects to /it/stalloni/<slug>
      if (path.startsWith('/stalloni/')) return false;
      return true;
    },
  })],
  server: {
    host: true,
    port: 4321,
    allowedHosts: ["reining-factory.loca.lt"]
  },
  i18n: {
    defaultLocale: 'it',
    locales: ['it', 'en'],
    routing: {
      prefixDefaultLocale: true,
    },
  },
});
