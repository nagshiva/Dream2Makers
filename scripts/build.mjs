import { readFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { siteModel } from '../src/cms/model.mjs';
import { readRecord } from './cms-store.mjs';
import { esc } from '../src/components/ui.mjs';


const root = fileURLToPath(new URL('../', import.meta.url));
const dist = join(root, 'dist');
const staging = mkdtempSync(join(root, '.site-build-'));
const next = join(staging, 'new');
const previous = join(staging, 'previous');
const record = process.env.D2M_BUILD_RECORD ? JSON.parse(readFileSync(process.env.D2M_BUILD_RECORD,'utf8')) : readRecord();
const model = siteModel(record.state);
const {company}=record.state.data;
const pages = model.index.filter(page=>page.path!=='/404.html');

// Relative, explicit files keep the same export usable on a static host and by double-click.
function portablePage(page) {
  const html = model.render(page.path);
  if (page.path === '/404.html') {
    // A missing page may be served at any depth or opened directly from disk.
    const css = readFileSync(join(root, 'public', 'assets', 'site.css'), 'utf8');
    return html.replace('<link rel="stylesheet" href="/assets/site.css">', () => '<style>' + css + '</style>');
  }
  return html.replace(/\b(href|data-src|src|srcset|poster)="(\/(?!\/)[^"]*)"/g, (_, attr, address) => {
    const pathname = address.split(/[?#]/, 1)[0];
    const tail = address.slice(pathname.length);
    const destination = pathname.endsWith('/') ? pathname + 'index.html' : pathname;
    return attr + '="' + posix.relative(page.path, destination) + tail + '"';
  });
}
try {
  cpSync(join(root, 'public'), next, {recursive:true});
  const paths = new Set();
  for (const page of model.index) {
    if (paths.has(page.path)) throw new Error('Duplicate page '+page.path);
    paths.add(page.path);
    if (!/^\/(?:[a-z0-9-]+\/)*$/.test(page.path) && page.path !== '/404.html') throw new Error('Invalid route '+page.path);
    const file = join(next, page.path, ...(page.path.endsWith('/') ? ['index.html'] : []));
    mkdirSync(dirname(file), {recursive:true});
    writeFileSync(file, portablePage(page));
  }
  const origin = company.publicOrigin || company.previewOrigin;
  writeFileSync(join(next, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+pages.map(p=>'  <url><loc>'+esc(origin+p.path)+'</loc></url>').join('\n')+'\n</urlset>\n');
  writeFileSync(join(next, 'robots.txt'), 'User-agent: *\n'+(company.publicOrigin?'Allow: /':'Disallow: /')+'\nSitemap: '+origin+'/sitemap.xml\n');
  if (existsSync(dist)) renameSync(dist, previous);
  try {
    renameSync(next, dist);
  } catch (error) {
    if (existsSync(previous) && !existsSync(dist)) renameSync(previous, dist);
    throw error;
  }
  console.log('Built '+pages.length+' pages, a 404 page, assets, sitemap.xml and robots.txt.');
} finally {
  if (existsSync(dist) || !existsSync(previous)) rmSync(staging, {recursive:true, force:true});
}
