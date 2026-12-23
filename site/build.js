// Builds the static site into site/dist from data/profile.public.json. No dependencies: node site/build.js
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const root = path.join(__dirname, '..'), src = path.join(__dirname, 'src'), out = path.join(__dirname, 'dist');
const d = JSON.parse(fs.readFileSync(path.join(root, 'data/profile.public.json'), 'utf8'));
const e = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const bare = u => u.replace(/^https?:\/\//, '').replace(/\/$/, '');
const ext = 'target="_blank" rel="noopener"', RES = '/resume/Aldrin-John-Dapetilla-Portfolio-Resume.pdf';
const proj = Object.fromEntries(d.projects.map(p => [p.slug, p])), cases = d.projects;
const cur = '<span class="cursor" aria-hidden="true"></span>';
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
for (const f of ['img', 'fonts']) fs.cpSync(path.join(src, f), path.join(out, f), { recursive: true });
const min = s => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\n\s*/g, '');
const css = min(fs.readFileSync(path.join(src, 'base.css'), 'utf8') + fs.readFileSync(path.join(src, 'extra.css'), 'utf8'));
const js = fs.readFileSync(path.join(src, 'app.js'), 'utf8'), jsName = `app.${crypto.createHash('md5').update(js).digest('hex').slice(0, 8)}.js`;
fs.writeFileSync(path.join(out, jsName), js);
const dim = n => { const b = fs.readFileSync(path.join(src, 'img', n)); const t = b.toString('latin1', 12, 16);
  if (t === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  if (t === 'VP8L') { const v = b.readUInt32LE(21); return [(v & 0x3fff) + 1, ((v >> 14) & 0x3fff) + 1]; }
  return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1]; };
const wh = n => { const [w, h] = dim(n); return `width="${w}" height="${h}"`; };

const person = { '@type': 'Person', '@id': d.siteUrl + '/#person', name: d.name, jobTitle: d.title, url: d.siteUrl + '/', email: 'mailto:' + d.email, image: d.siteUrl + '/img/' + d.photo,
  homeLocation: { '@type': 'Place', name: d.location }, sameAs: [d.linkedin, d.github].filter(Boolean),
  knowsAbout: ['Web design', 'WordPress', 'Elementor', 'Avada', 'On-page SEO', 'Landing pages', 'Location pages', 'AI-assisted web development'],
  worksFor: { '@type': 'Organization', name: d.agency.name, url: d.agency.url } };
const website = { '@type': 'WebSite', '@id': d.siteUrl + '/#website', url: d.siteUrl + '/', name: d.name, inLanguage: 'en', publisher: { '@id': person['@id'] } };
const work = p => ({ '@type': 'CreativeWork', '@id': `${d.siteUrl}/work/${p.slug}/#work`, name: p.name + ' website', url: `${d.siteUrl}/work/${p.slug}/`, description: p.line, about: p.industry, contributor: { '@id': person['@id'] }, sameAs: p.url });

function page({ file, url, title, desc, body, graph, home, noindex, preload }) {
  const canon = d.siteUrl + url, nav = [['Work', '#work'], ['Expertise', '#expertise'], ['Experience', '#experience'], ['About', '#about'], ['Questions', '#questions']];
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${e(title)}</title>
<meta name="description" content="${e(desc)}">
${noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${canon}">`}
<meta name="theme-color" content="#141517">
<meta property="og:type" content="${home ? 'profile' : 'article'}">
<meta property="og:site_name" content="${d.name}">
<meta property="og:title" content="${e(title)}">
<meta property="og:description" content="${e(desc)}">
<meta property="og:url" content="${canon}">
<meta property="og:image" content="${d.siteUrl}/og.jpg">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${d.name}, ${e(d.title)}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preload" href="/fonts/archivo.woff2" as="font" type="font/woff2" crossorigin>
${preload || ''}<style>${css}</style>
${graph ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c')}</script>` : ''}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
${home ? hero() : ''}
<header class="dock"${home ? '' : ' style="margin-top:0"'}><div class="wrap"><a class="wm" href="${home ? '#top' : '/'}" aria-label="${d.name}, ${home ? 'back to top' : 'home'}">aldrin${cur}</a>
<nav aria-label="Main"><ul>${nav.map(([t, h]) => `<li><a href="${home ? '' : '/'}${h}">${t}</a></li>`).join('')}</ul></nav>
<a class="btn btn-lime" href="${home ? '' : '/'}#contact">Hire me</a></div></header>
<main id="main" tabindex="-1">
${body}
</main>
<footer><div class="wrap"><span>© ${new Date().getFullYear()} ${d.name}. ${e(d.title)}, Philippines.</span>
<nav aria-label="Footer"><a href="mailto:${d.email}">Email</a><a href="${d.whatsapp}" ${ext}>WhatsApp</a><a href="${d.linkedin}" ${ext}>LinkedIn</a><a href="${RES}" download>Resume</a><a href="${d.agency.url}">${e(d.agency.name)}</a></nav></div></footer>
<script src="/${jsName}" defer></script>
</body>
</html>`;
  const f = path.join(out, file); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, html);
}

const I = (p, s = 18, w = 2) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
function hero() {
  const lite = d.sites.map(s => ({ id: s.id, name: s.name, short: s.short, url: s.url, where: s.where, desc: s.desc, platform: s.platform, industry: d.categories[s.cat], case: s.case, via: proj[s.id]?.via }));
  const tile = (s, i) => `<li class="tile"${i > 5 ? ' hidden' : ''} data-k="${e([s.name, s.where, d.categories[s.cat], s.platform].join(' ').toLowerCase())}"><a href="${s.case ? `/work/${s.id}/` : s.url}" data-open="${s.id}"><img src="/img/${s.id}-thumb.webp" alt="" width="92" height="55"${i > 5 ? ' loading="lazy"' : ''}><span>${e(s.short)}</span></a></li>`;
  return `<div class="stage" id="top"><section class="win" aria-label="Introduction and work browser">
<div class="strip"><div class="lights" aria-hidden="true"><i></i><i></i><i></i></div><div class="tabs" id="tabs" role="group" aria-label="Open sites"></div>
<button class="newtab-btn" id="plus" type="button" aria-label="Search my work">${I('<path d="M12 5v14M5 12h14"/>', 16, 2.2)}</button></div>
<div class="tool"><button class="ib" id="back" type="button" aria-label="Back" disabled>${I('<path d="M19 12H5M12 19l-7-7 7-7"/>')}</button><button class="ib" id="fwd" type="button" aria-label="Forward" disabled>${I('<path d="M5 12h14M12 5l7 7-7 7"/>')}</button><button class="ib" id="reload" type="button" aria-label="Reload">${I('<path d="M21 12a9 9 0 1 1-3-6.7L21 8M21 3v5h-5"/>', 17)}</button>
<div class="omni">${I('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>', 14, 2.2)}<span class="url" id="url" data-home="${d.siteUrl}"><b>${bare(d.siteUrl)}</b></span><a id="liveLink" href="#work" target="_blank" rel="noopener" hidden><span>Visit live site</span>${I('<path d="M7 17 17 7M8 7h9v9"/>', 13, 2.4)}</a></div>
<a class="btn btn-lime" href="#contact">Hire me</a></div>
<nav class="bm" aria-label="Sections">${[['Work', 'work'], ['Expertise', 'expertise'], ['AI & Automation Lab', 'lab'], ['About', 'about'], ['Experience', 'experience'], ['Process', 'process']].map(([t, h]) => `<a href="#${h}">${e(t)}</a>`).join('')}<span class="sep" aria-hidden="true"></span><a class="hire" href="#contact">Hire me</a></nav>
<div class="vp"><div class="load" id="load"></div>
<div class="pane" id="ntp"><div class="ntp"><div class="ntp-copy"><p class="who">${d.name}${cur}</p>
<h1>I design websites that look good, get found, and turn visitors into customers.</h1>
<p class="sub">I’m a web designer and WordPress developer in ${e(d.location)}. I build for marketing agencies, churches and home service companies, and I plan the SEO into the page from the start.</p>
<div class="cta"><a class="btn btn-ink" href="#work">View my work</a><a class="btn btn-ghost" href="${RES}" download>Download resume</a></div>
<p class="avail"><i aria-hidden="true"></i>${e(d.availability)}</p></div>
<img class="ntp-photo" src="/img/${d.photo}" alt="${d.name} sitting on a folding chair, looking to the side" ${wh(d.photo)} fetchpriority="high">
<div class="ntp-work"><div class="search">${I('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>', 20, 2.2)}<input id="q" type="search" placeholder="Try “roofing” or “Avada”" aria-label="Search my work" autocomplete="off"></div>
<ul class="tiles" id="tiles" aria-label="Websites">${d.sites.map(tile).join('')}</ul><p class="nores" id="nores" role="status" hidden>Nothing matches. Try “church” or “Elementor”.</p></div></div></div>
<div class="pane" id="projPane" hidden><div class="proj"><div class="shotpane" id="shotpane" tabindex="0" role="region" aria-label="Website screenshot"><img id="shot" alt="" src="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=="></div><aside class="info" id="info" aria-live="polite" aria-label="About this website"></aside></div></div>
</div></section></div><script type="application/json" id="sites">${JSON.stringify(lite).replace(/</g, '\\u003c')}</script>`;
}

const cats = Object.entries(d.categories);
const row = s => `<li class="hrow"><img class="th" src="/img/${s.id}-thumb.webp" alt="" width="104" height="62" loading="lazy"><div><h4 class="name" style="margin:0">${s.case ? `<a href="/work/${s.id}/">${e(s.name)}</a>` : e(s.name)}</h4><span class="where">${e(s.where)}</span></div><div class="desc">${e(s.desc)}<small>${e(s.platform)}${proj[s.id]?.via ? `, through ${e(proj[s.id].via)}` : ''}</small></div><div class="acts">${s.case ? `<a class="sm sm-open" href="/work/${s.id}/" aria-label="Case study: ${e(s.name)}">Case study</a>` : `<button class="sm sm-open" type="button" data-open="${s.id}" hidden aria-label="Preview: ${e(s.name)}">Preview</button>`}<a class="sm sm-live" href="${s.url}" ${ext} aria-label="Live site: ${e(s.name)} (opens in a new tab)">Live site</a></div></li>`;
const exp = (x, i) => `<details class="exp"${i ? '' : ' open'}><summary><h3>${e(x.title)}</h3><p>${e(x.value)}</p><i aria-hidden="true"></i></summary><div class="exp-b"><p>${e(x.text)}</p><dl><dt>What I do</dt><dd>${e(x.skills.join(', '))}</dd>${x.tools.length ? `<dt>Tools</dt><dd>${e(x.tools.join(', '))}</dd>` : ''}${x.learning ? `<dt>Learning now</dt><dd>${e(x.learning.join(', '))}</dd>` : ''}${x.projects.length ? `<dt>See it in</dt><dd>${x.projects.map(s => `<a href="/work/${s}/">${e(proj[s].name)}</a>`).join(', ')}</dd>` : ''}</dl></div></details>`;
const job = j => `<article class="job"><div class="dt">${e(j.dates || '')}</div><div><h3>${e(j.title)}</h3><p class="co">${e(j.company)}</p><ul>${j.bullets.map(b => `<li>${e(b)}</li>`).join('')}</ul></div></article>`;

page({ file: 'index.html', url: '/', home: true, title: `${d.name} | ${d.title}`,
  desc: 'Web designer and WordPress developer in the Philippines. 40+ websites managed and built for agencies, churches, roofers and landscapers. Open to remote work.',
  preload: `<link rel="preload" href="/img/${d.photo}" as="image" type="image/webp">\n`,
  graph: [{ '@type': 'ProfilePage', '@id': d.siteUrl + '/#page', url: d.siteUrl + '/', name: `${d.name}, ${d.title}`, isPartOf: { '@id': website['@id'] }, mainEntity: { '@id': person['@id'] }, inLanguage: 'en' }, person, website, ...cases.map(work)],
  body: `<div class="wrap">
<p class="cred">More than 40 websites managed and built, over 30 of them in Elementor.<small>Most were for churches, roofers, landscapers and other service businesses in the United States, working with marketing agencies such as Creative Church Marketing and Lawn and Land Marketing.</small></p>
<section class="sec" id="work" aria-labelledby="h-work"><div class="sec-h"><h2 id="h-work">Every site, one list.</h2><p>${d.sites.length} live websites. Six have a case study. Some were built through agencies, so I show my part of the work, not a client relationship.</p></div>
<div class="filters" id="filters" role="group" aria-label="Filter by industry" hidden><button class="chip" type="button" data-cat="all" aria-pressed="true">All <span>${d.sites.length}</span></button>${cats.map(([k, t]) => `<button class="chip" type="button" data-cat="${k}" aria-pressed="false">${e(t)} <span>${d.sites.filter(s => s.cat === k).length}</span></button>`).join('')}</div>
${cats.map(([k, t]) => `<div class="hgroup" data-cat="${k}"><h3>${e(t)}</h3><ul class="hist">${d.sites.filter(s => s.cat === k).map(row).join('')}</ul></div>`).join('')}</section>
<section class="sec" id="expertise" aria-labelledby="h-exp"><div class="sec-h"><h2 id="h-exp">What I can take off your list.</h2><p>Work I have done comes first. Anything I’m still learning is labeled that way.</p></div>${d.expertise.map(exp).join('')}</section></div>
<section class="paper" id="lab" aria-labelledby="h-lab"><div class="wrap"><h2 id="h-lab">AI &amp; Automation Lab</h2><p class="in">Personal projects where I test what AI can do reliably. They are not client work.</p><div class="labs">${d.lab.map(l => `<article class="lab"><h3>${e(l.name)}</h3><span class="st">${e(l.status)}: ${e(l.stage.toLowerCase())}</span><p>${e(l.text)}</p><dl><div><dt>Works today</dt><dd>${e(l.works)}</dd></div><div><dt>Planned</dt><dd>${e(l.next)}</dd></div></dl></article>`).join('')}</div></div></section>
<div class="wrap"><section class="sec half" id="about" aria-labelledby="h-about"><h2 id="h-about">A designer who has run the floor.</h2><div><p class="big">I’ve managed a restaurant and handled billing calls for Xfinity customers. Those jobs taught me what a business owner worries about: is the phone ringing, and are people being looked after?</p>
<p>That’s how I look at a website. The design has to be good, but it also has to answer the questions a customer arrives with and make the next step obvious. I’m studying entrepreneurship at STCAST for the same reason: I want to understand the business behind the page.</p>
<p>Today I design and build mainly in WordPress, for agencies and for service businesses. I also founded <a href="${d.agency.url}">${e(d.agency.name)}</a>. I use Claude to work faster, and I check everything it gives me before a client sees it.</p></div></section>
<section class="sec half" id="experience" aria-labelledby="h-jobs"><div><h2 id="h-jobs">Experience</h2><p style="margin:24px 0 0"><a class="btn btn-ghost" href="${RES}" download>Download resume</a></p></div><div>${d.experience.map(job).join('')}</div></section>
<section class="sec half" id="toolkit" aria-labelledby="h-stk"><h2 id="h-stk">Tools I use</h2><dl class="stk">${d.stack.map(([a, l]) => `<div><dt>${e(a)}</dt><dd>${e(l.join(', '))}</dd></div>`).join('')}</dl></section></div>
<section class="paper" id="process" aria-labelledby="h-proc"><div class="wrap"><h2 id="h-proc">How a project runs.</h2><p class="in">AI helps at each step. The decisions, and the testing, are mine. The marked line under each step says where one ends and the other begins.</p><ol class="proc">${d.process.map(([a, b, c], i) => `<li><h3><b>${i + 1}</b>${e(a)}</h3><p>${e(b)}</p><p class="ai">${e(c)}</p></li>`).join('')}</ol></div></section>
<div class="wrap"><section class="sec half" id="agencies" aria-labelledby="h-ag"><div><h2 id="h-ag">For employers and agencies</h2><div class="paths"><a class="btn btn-lime" href="#contact" data-inquiry="Full-time role">Discuss a role</a><a class="btn btn-ghost" href="#contact" data-inquiry="White-label or agency partnership">Partner as an agency</a><a class="btn btn-ghost" href="#contact" data-inquiry="Freelance project">Start a project</a></div></div><ul class="str">${d.agencies.map(([a, b]) => `<li><h3>${e(a)}</h3><p>${e(b)}</p></li>`).join('')}</ul></section>
<section class="sec half" id="questions" aria-labelledby="h-faq"><h2 id="h-faq">Common questions</h2><div class="faq">${d.faq.map(([q, a], i) => `<details${i ? '' : ' open'}><summary>${e(q)}</summary><p>${e(a)}</p></details>`).join('')}</div></section>
<section class="sec" id="contact" aria-labelledby="h-contact"><div class="sec-h"><h2 id="h-contact">Let’s work together.</h2><p>${e(d.availability)}, remotely. Tell me what you need and when you need it.</p></div><div class="contact"><div class="direct">
<a href="mailto:${d.email}"><span><small>Email</small><strong>${d.email}</strong></span></a><a href="${d.whatsapp}" ${ext}><span><small>WhatsApp</small><strong>+63 960 519 7762</strong></span></a><a href="${d.linkedin}" ${ext}><span><small>LinkedIn</small><strong>${d.name}</strong></span></a><a href="${RES}" download><span><small>Resume</small><strong>Download the PDF</strong></span></a></div>
<form class="hire" id="hireForm" novalidate action="${d.formEndpoint.replace('/ajax', '')}" method="post" data-endpoint="${d.formEndpoint}" data-email="${d.email}">
<div class="fld"><label for="c-name">Name</label><input id="c-name" name="name" autocomplete="name" required></div><div class="fld"><label for="c-co">Company (optional)</label><input id="c-co" name="company" autocomplete="organization"></div><div class="fld"><label for="c-email">Email</label><input id="c-email" name="email" type="email" autocomplete="email" required></div><div class="fld"><label for="c-type">What’s this about?</label><select id="c-type" name="inquiry"><option>Full-time role</option><option>Part-time role</option><option>White-label or agency partnership</option><option>Freelance project</option><option>Something else</option></select></div><div class="fld full"><label for="c-msg">Message</label><textarea id="c-msg" name="message" required></textarea></div>
<input type="hidden" name="_subject" value="New inquiry from your portfolio"><input type="text" name="_honey" style="display:none" tabindex="-1" autocomplete="off" aria-hidden="true"><button class="btn btn-lime" type="submit">Send message</button><p class="msg" role="status"></p></form></div></section></div>` });

cases.forEach((p, i) => { const nx = cases[(i + 1) % cases.length], url = `/work/${p.slug}/`, s = (h, t) => `<section><h2>${h}</h2>${Array.isArray(t) ? `<ul>${t.map(x => `<li>${e(x)}</li>`).join('')}</ul>` : `<p>${e(t)}</p>`}</section>`;
  page({ file: `work/${p.slug}/index.html`, url, title: `${p.name} case study | ${d.name}`, desc: `${p.line} My role: ${p.role.toLowerCase()}.`,
    preload: `<link rel="preload" as="image" type="image/webp" href="/img/${p.slug}.webp" imagesrcset="/img/${p.slug}-700.webp 700w, /img/${p.slug}.webp ${dim(p.slug + '.webp')[0]}w" imagesizes="(max-width:900px) 74vw, 1000px">\n`,
    graph: [{ '@type': 'WebPage', '@id': d.siteUrl + url, url: d.siteUrl + url, name: `${p.name} website case study`, isPartOf: { '@id': website['@id'] }, about: { '@id': work(p)['@id'] }, author: { '@id': person['@id'] } }, work(p), person, website,
      { '@type': 'BreadcrumbList', itemListElement: [['Home', '/'], ['Work', '/#work'], [p.name, url]].map(([n, u], k) => ({ '@type': 'ListItem', position: k + 1, name: n, item: d.siteUrl + u })) }],
    body: `<article class="wrap"><header class="case-top"><nav class="crumb" aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/#work">Work</a> / <span aria-current="page">${e(p.name)}</span></nav><h1>${e(p.name)}</h1><p class="line">${e(p.line)}</p>
<dl class="meta">${[['Industry', p.industry], ['Location', p.place], ['Project', p.type], ['Platform', p.platform], ['My role', p.role + (p.via ? `, through ${p.via}` : '')]].map(([a, b]) => `<div><dt>${a}</dt><dd>${e(b)}</dd></div>`).join('')}<div><dt>Live site</dt><dd><a href="${p.url}" ${ext}>${bare(p.url)}</a></dd></div></dl></header>
<div class="prev"><figure><img src="/img/${p.slug}.webp" srcset="/img/${p.slug}-700.webp 700w, /img/${p.slug}.webp ${dim(p.slug + '.webp')[0]}w" sizes="(max-width:900px) 74vw, 1000px" alt="${e(p.name)} website on a desktop screen" ${wh(p.slug + '.webp')} fetchpriority="high"><figcaption>Desktop</figcaption></figure><figure><img src="/img/${p.slug}-mobile.webp" alt="${e(p.name)} website on a phone" ${wh(p.slug + '-mobile.webp')}><figcaption>Phone</figcaption></figure></div>
<div class="story">${s('The challenge', p.challenge)}${s('What I did', p.did)}${s('Design decisions', p.decisions)}${s('Search', p.seo)}${s('Calls and inquiries', p.conversion)}${s('Delivered', p.deliverables)}${s('Results', 'I don’t have verified traffic or lead figures for this project, so I’m showing the work itself. The live site may have changed since I worked on it.')}</div>
<div class="next"><a class="btn btn-lime" href="${p.url}" ${ext}>Visit the live site</a><a class="btn btn-ghost" href="/work/${nx.slug}/">Next: ${e(nx.name)}</a></div></article>` }); });

page({ file: '404.html', url: '/404', noindex: true, title: `Page not found | ${d.name}`, desc: 'This page does not exist.', body: `<div class="wrap case-top"><h1>This page isn’t here.</h1><p class="line">The link may be old or mistyped. My work and contact details are on the home page.</p><p class="next"><a class="btn btn-lime" href="/">Go to the home page</a></p></div>` });
fs.writeFileSync(path.join(out, 'favicon.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#141517"/><rect x="22" y="14" width="20" height="36" rx="3" fill="#C6F432"/></svg>`);
fs.writeFileSync(path.join(out, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${d.siteUrl}/sitemap.xml\n`);
const day = new Date().toISOString().slice(0, 10);
fs.writeFileSync(path.join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['/', ...cases.map(p => `/work/${p.slug}/`)].map(u => `  <url><loc>${d.siteUrl}${u}</loc><lastmod>${day}</lastmod></url>`).join('\n')}\n</urlset>\n`);
fs.writeFileSync(path.join(out, 'vercel.json'), JSON.stringify({ trailingSlash: true, headers: [{ source: '/(img|fonts)/(.*)', headers: [{ key: 'Cache-Control', value: 'public, max-age=2592000' }] }, { source: '/(.*)', headers: [{ key: 'X-Content-Type-Options', value: 'nosniff' }, { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' }] }] }, null, 2));
fs.mkdirSync(path.join(out, 'resume')); fs.copyFileSync(path.join(root, 'resumes/Aldrin-John-Dapetilla-Portfolio-Resume.pdf'), path.join(out, RES));
if (fs.existsSync(path.join(src, 'og.jpg'))) fs.copyFileSync(path.join(src, 'og.jpg'), path.join(out, 'og.jpg'));
console.log('Built', cases.length + 2, 'pages');
