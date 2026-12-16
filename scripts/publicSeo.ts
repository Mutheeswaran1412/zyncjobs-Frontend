import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import type { Plugin, ResolvedConfig } from 'vite';
import { SEO_MAP } from '../src/config/pageSeo';
import { candidateJourney, candidateJourneySteps, candidateTools } from '../src/config/candidateHomeContent';

const links = [
  { href: '/job-listings', label: 'Find Jobs' },
  { href: '/companies', label: 'Explore Companies' },
  { href: '/employers', label: 'For Employers' },
  { href: '/help', label: 'Help Center' },
];

const headings: Record<string, string> = {
  '/': 'Find your next job on ZyncJobs',
  '/job-listings': 'Browse jobs',
  '/companies': 'Explore companies',
  '/employers': 'Hire the right talent',
  '/about': 'About ZyncJobs',
  '/features': 'ZyncJobs features',
  '/why-zyncjobs': 'Why ZyncJobs?',
  '/contact': 'Contact ZyncJobs',
  '/help': 'Help Center',
  '/interview-tips': 'Interview tips',
  '/terms': 'Terms & Conditions',
  '/privacy': 'Privacy Policy',
  '/accessibility': 'Accessibility',
};

const escape = (text: string) => text.replace(/[&<>"']/g, character =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]!);

function renderHomeSections() {
  return `<section id="how-it-works" class="mt-12 space-y-4">
    <p>${escape(candidateJourney.label)}</p>
    <h2 class="text-2xl font-bold">${escape(candidateJourney.title + ' ' + candidateJourney.highlight)}</h2>
    <p>${escape(candidateJourney.description)}</p>
    <ol class="grid gap-4 sm:grid-cols-2">
      ${candidateJourneySteps.map(step => `<li class="rounded-xl border border-slate-200 p-4"><h3 class="font-semibold">${escape(step.label)}</h3><p>${escape(step.desc)}</p></li>`).join('')}
    </ol>
  </section>
  <section class="mt-12 space-y-4">
    <h2 class="text-2xl font-bold">${escape(candidateTools.title + ' ' + candidateTools.highlight)}</h2>
    <p>${escape(candidateTools.description)}</p>
    <div class="grid gap-4 sm:grid-cols-2">
      ${Object.values(candidateTools.cards).map(tool => `<article class="rounded-xl border border-slate-200 p-4"><h3 class="font-semibold">${escape(tool.title)}</h3><p>${escape(tool.description)}</p></article>`).join('')}
    </div>
  </section>`;
}

function render(shell: string, pathname: string, origin: string) {
  const { title, description } = SEO_MAP[pathname];
  const pageUrl = new URL(pathname, origin).href;
  const schema = pathname === '/'
    ? { '@context': 'https://schema.org', '@type': 'WebSite', name: 'ZyncJobs', url: pageUrl }
    : {
      '@context': 'https://schema.org', '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: new URL('/', origin).href },
        { '@type': 'ListItem', position: 2, name: headings[pathname], item: pageUrl },
      ],
    };
  const meta = [
    `<title>${escape(title)}</title>`,
    `<meta name="description" content="${escape(description)}">`,
    `<link rel="canonical" href="${escape(pageUrl)}">`,
    ...[['og:title', title], ['og:description', description], ['og:url', pageUrl]].map(([property, content]) =>
      `<meta property="${property}" content="${escape(content)}">`),
    ...[['twitter:title', title], ['twitter:description', description]].map(([name, content]) =>
      `<meta name="${name}" content="${escape(content)}">`),
    `<script type="application/ld+json">${JSON.stringify(schema).replace(/</g, '\\u003c')}</script>`,
  ].join('\n');
  const pageLinks = pathname === '/' ? Object.entries(headings).map(([href, label]) => ({ href, label })) : links;
  const content = `<main class="mx-auto max-w-4xl px-6 py-16"><h1 class="text-3xl font-bold">${escape(headings[pathname])}</h1><p class="mt-4 text-slate-700">${escape(description)}</p><nav aria-label="Explore ZyncJobs" class="mt-6 flex flex-wrap gap-4">${pageLinks.filter(link => link.href !== pathname).map(link => `<a class="text-blue-700 underline" href="${link.href}">${escape(link.label)}</a>`).join('')}</nav>${pathname === '/' ? renderHomeSections() : ''}</main>`;

  if (!shell.includes('<!-- seo-content-start -->')) throw new Error('Public SEO template marker is missing');
  return shell
    .replace(/<title>[^]*?<\/title>/i, '')
    .replace(/<meta\s+(?:name|property)="(?:description|og:title|og:description|og:url|twitter:title|twitter:description)"[^>]*>/gi, '')
    .replace(/<noscript>[^]*?<\/noscript>/i, '')
    .replace('</head>', () => `${meta}\n</head>`)
    .replace(/<!-- seo-content-start -->[^]*?<!-- seo-content-end -->/, () => content);
}

export function publicSeo(): Plugin {
  let config: ResolvedConfig;
  return {
    name: 'zyncjobs-public-seo',
    apply: 'build',
    configResolved(resolved) { config = resolved; },
    async closeBundle() {
      if (config.mode !== 'production') return;
      const output = resolve(config.root, config.build.outDir);
      const shell = await readFile(resolve(output, 'index.html'), 'utf8');
      const directory = resolve(output, 'seo-pages');
      await mkdir(directory, { recursive: true });
      await writeFile(resolve(directory, 'app-only.html'), shell.replace(
        /<\/head>/i, '<meta name="robots" content="noindex" data-app-only>\n</head>',
      ));
      await Promise.all(Object.keys(headings).map(pathname => writeFile(
        resolve(directory, `${pathname === '/' ? 'home' : pathname.slice(1)}.html`),
        render(shell, pathname, 'https://www.zyncjobs.com'),
      )));
    },
  };
}
