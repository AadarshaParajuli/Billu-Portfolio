import { bookshelfHome, bookDialog, shelfPage } from '../src/bookshelf/views.mjs'
import { contactAssets, contactDialog } from '../src/contact/views.mjs'
import { buildBlog } from './blog.mjs'
import { site, deploymentSite, pagesSite, cover, profilePage } from '../src/content/identity.mjs'
import { highlights, discovery, feedPanel } from '../src/blog/views.mjs'
import { buildArcade } from './arcade.mjs'
import { createHash } from 'node:crypto'
import { posix } from 'node:path'
import { readFileSync, writeFileSync, cpSync, mkdirSync, readdirSync, rmSync } from 'node:fs'
import { person } from '../src/content/profile.mjs'
import { games } from '../src/content/games.mjs'
import { esc } from '../src/components.mjs'
import { favicon, faviconLink } from '../src/brand.mjs'
import { heroSrc, header, home } from '../src/sections/home.mjs'
import { story, readingQuote } from '../src/sections/story.mjs'
import { focus } from '../src/sections/focus.mjs'
import { closing } from '../src/sections/closing.mjs'
import { expandBreakpoints } from '../src/breakpoints.mjs'

mkdirSync('dist', { recursive: true })
// The verification file belongs to the GitHub Pages URL-prefix property only.
for (const file of readdirSync('.').filter((name) => /^google[a-z0-9]+\.html$/i.test(name))) {
  if (deploymentSite === pagesSite && !process.env.VERCEL) {
    if (readFileSync(file, 'utf8').trim() !== 'google-site-verification: ' + file)
      throw Error('Check the Google verification file ' + file)
    cpSync(file, 'dist/' + file)
  } else {
    // A reused build directory might still contain a previous Pages build.
    rmSync('dist/' + file, { force: true })
  }
}
cpSync('assets', 'dist/assets', { recursive: true })
writeFileSync('dist/assets/favicon.svg', favicon)
cpSync('src/shared.js', 'dist/shared.js')
cpSync('src/contact/contact.css', 'dist/contact.css')
cpSync('src/contact/contact.js', 'dist/contact.js')
for (const [dir, ext] of [
  ['styles', 'css'],
  ['motion', 'js'],
]) {
  const files = readdirSync('src/' + dir)
    .filter((f) => f.endsWith('.' + ext))
    .sort()
  const body = files.map((f) => readFileSync(`src/${dir}/${f}`, 'utf8')).join('\n')
  writeFileSync('dist/site.' + ext, ext === 'js' ? `(() => {\n'use strict'\n${body}\n})()` : body)
}

mkdirSync('dist/bookshelf', { recursive: true })
writeFileSync('dist/bookshelf.css', ['00-base', '47-bookshelf', '99-motion']
  .map(file => readFileSync('src/styles/' + file + '.css', 'utf8')).join('\n'))
cpSync('src/bookshelf/client.js', 'dist/bookshelf.js')
writeFileSync('dist/bookshelf/index.html', shelfPage())
const posts = buildBlog()
const title = esc(person.name + ' — ' + person.role)
const description = esc(person.description)
writeFileSync(
  'dist/index.html',
  `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title>
<meta name="description" content="${description}">
<meta name="author" content="${esc(person.name)}">
<meta name="theme-color" content="#f2f1e7">
<link rel="canonical" href="${site}">
${discovery('./')}
<meta property="og:url" content="${site}">
<meta property="og:image" content="${site + cover}">
<meta property="og:type" content="profile">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta name="twitter:card" content="summary">
<meta name="twitter:title" content="${title}">
<meta name="twitter:description" content="${description}">
${faviconLink('./')}
<link rel="preload" href="./assets/fonts/anton.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="./assets/fonts/mona-sans.woff2" as="font" type="font/woff2" crossorigin>
${heroSrc.map((src) => `<link rel="preload" as="image" fetchpriority="high" ${src.replace('src=', 'href=').replace('srcset=', 'imagesrcset=').replace('sizes=', 'imagesizes=')}>`).join('\n')}
<link rel="stylesheet" href="./site.css">
${contactAssets('./')}
<script type="application/ld+json">${JSON.stringify(profilePage).replaceAll('<', '\\u003c')}</script>
<script>
  document.documentElement.classList.add('js')
  try {
    if(!location.hash && !matchMedia('(prefers-reduced-motion: reduce)').matches && !sessionStorage.getItem('billu:intro')){
      document.documentElement.classList.add('opening')
      sessionStorage.setItem('billu:intro','1')
    }
  } catch {}
</script>
<script defer src="./shared.js"></script>
<script defer src="./site.js"></script>
<script defer src="./bookshelf.js"></script>
</head>
<body>
${header}
<main>
${home}
${story}
${focus}
${highlights(posts)}
${readingQuote}
${bookshelfHome()}
</main>
${closing}
${bookDialog}
${feedPanel('./')}
${contactDialog()}
</body>
</html>`,
)
buildArcade()

// Scope cache keys to the generated portfolio bundles, leaving game files untouched.
const bundles = [
  ...(posts.some(post => post.hasCalculator) ? ['position-size.css', 'position-size.js'] : []),
  'site.css', 'site.js', 'journal.css', 'bookshelf.css', 'arcade.css',
  'contact.css', 'rss/preview.css', 'arcade.js',
]
const versions = new Map(bundles.map((name) => {
  const path = 'dist/' + name
  const source = readFileSync(path, 'utf8')
  const bundle = expandBreakpoints(source)
  if (bundle !== source) writeFileSync(path, bundle)
  const hash = createHash('sha256').update(bundle).digest('hex')
  return [name, hash.slice(0, 12)]
}))
const pages = [
  'index.html', 'bookshelf/index.html', 'blog/index.html', 'rss/index.html', 'games/index.html',
  ...posts.map((post) => 'blog/' + post.slug + '/index.html'),
  ...games.filter((game) => game.published).map((game) => 'games/' + game.id + '/play.html'),
]
// Optional visitor analytics: the Google tag is loaded only after consent.
const analyticsMarkup = `<script data-billu-analytics>
(() => {
  const id = 'G-LT47YVVH5P';
  const key = 'billu:analytics-consent:v1';
  const host = document.createElement('div');
  host.id = 'billu-analytics-privacy';
  const root = host.attachShadow({mode: 'open'});
  const lifetime = 180 * 86400000;
  let preference = null;
  let started = false;
  try {
    const stored = JSON.parse(localStorage.getItem(key) || 'null');
    if (stored && Date.now() - stored.time < lifetime &&
        ['allow', 'deny'].includes(stored.choice)) preference = stored.choice;
  } catch {}
  window['ga-disable-' + id] = preference !== 'allow';
  function start() {
    if (started) return;
    started = true;
    window['ga-disable-' + id] = false;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function(){ window.dataLayer.push(arguments); };
    window.gtag('consent', 'default', {
      analytics_storage: 'denied', ad_storage: 'denied',
      ad_user_data: 'denied', ad_personalization: 'denied'
    });
    window.gtag('consent', 'update', {analytics_storage: 'granted'});
    window.gtag('js', new Date());
    const page = new URL(location.href);
    for (const name of [...page.searchParams.keys()]) {
      if (!['utm_source','utm_medium','utm_campaign','utm_content','utm_term','utm_id'].includes(name)) page.searchParams.delete(name);
    }
    page.hash = '';
    let referrer = '';
    try {
      const ref = new URL(document.referrer);
      referrer = ref.origin + ref.pathname;
    } catch {}
    window.gtag('config', id, {
      allow_google_signals: false, allow_ad_personalization_signals: false,
      cookie_domain: 'none',
      cookie_path: location.pathname.startsWith('/Billu-Portfolio/') ? '/Billu-Portfolio/' : '/',
      cookie_expires: 7776000,
      page_location: page.href, page_referrer: referrer
    });
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    document.head.append(script);
  }
  function save(choice) {
    const revoke = started && choice === 'deny';
    preference = choice;
    try { localStorage.setItem(key, JSON.stringify({choice, time: Date.now()})); } catch {}
    if (choice === 'allow') start();
    else {
      window['ga-disable-' + id] = true;
      if (revoke) {
        window.gtag('consent', 'update', {analytics_storage: 'denied'});
        for (const name of ['_ga', '_ga_' + id.slice(2)]) {
          for (const path of ['/', '/Billu-Portfolio/']) {
            document.cookie = name + '=; Max-Age=0; Path=' + path + '; SameSite=Lax; Secure';
          }
        }
      }
    }
    render(false);
    if (revoke) location.reload();
  }
  function render(open) {
    root.innerHTML = '<style>:host{position:fixed;right:12px;bottom:12px;z-index:2147483000;font:14px/1.45 system-ui,sans-serif;color:#f2f1e7} .panel{box-sizing:border-box;width:min(340px,calc(100vw - 24px));padding:14px;background:#202419;border:1px solid #666d56;border-radius:12px;box-shadow:0 7px 24px #0004} p{margin:0 0 10px} a{color:inherit;text-decoration:underline} .actions{display:flex;gap:8px;flex-wrap:wrap} button{font:inherit;cursor:pointer;border:1px solid #9ca28b;border-radius:6px;padding:8px 12px;color:inherit;background:#303527} button:focus-visible,a:focus-visible{outline:2px solid #c8ff45;outline-offset:3px} .settings{font-size:12px;padding:5px 8px;opacity:.93}</style>' +
      (open ? '<section class="panel" role="region" aria-label="Analytics privacy choices"><p>This site uses optional Google Analytics to understand visits and improve content. Analytics cookies are used only if you allow them. <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noopener noreferrer">Learn more</a>.</p><div class="actions"><button type="button" data-choice="allow">Allow analytics</button><button type="button" data-choice="deny">Reject analytics</button></div></section>' : '<button class="settings" type="button" aria-label="Change analytics privacy choices">Privacy settings</button>');
    if (open) {
      root.querySelectorAll('[data-choice]').forEach(button => button.addEventListener('click', () => save(button.dataset.choice)));
    } else root.querySelector('button').addEventListener('click', () => render(true));
  }
  document.body.append(host);
  render(preference === null);
  if (preference === 'allow') start();
})();
</script>`
for (const page of pages) {
  const path = 'dist/' + page
  const html = readFileSync(path, 'utf8')
  const versioned = html.replace(/(?:href|src)="((?:\.\.?\/)+[\w.-]+)(?=")/g, (attr, url) => {
    const version = versions.get(posix.join(posix.dirname(page), url))
    return version ? attr + '?v=' + version : attr
  })
  if (!versioned.includes('</body>')) throw Error('Missing body closing tag: ' + page)
  writeFileSync(path, versioned.replace('</body>', analyticsMarkup + '\n</body>'))
}
console.log('Built personal site and arcade')
