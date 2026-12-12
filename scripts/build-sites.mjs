import { execFileSync } from 'node:child_process'
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises'
import path from 'node:path'

execFileSync('node', ['node_modules/vite/bin/vite.js', 'build'], { stdio: 'inherit' })
const assets = {}
async function visit(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name)
    if (entry.isDirectory()) await visit(file)
    else assets['/' + path.relative('dist', file).split(path.sep).join('/')] = (await readFile(file)).toString('base64')
  }
}
await visit('dist')
// Bundle the self-contained API and validation module without adding dependencies.
const validation = (await readFile('lib/sites-validation.js', 'utf8')).replaceAll('export function ', 'function ')
const api = (await readFile('sites/worker.js', 'utf8')).replace(/^import .*\n/, '').replace('export async function handleApi', 'async function handleApi')
const source = `${validation}\n${api}\nconst assets = ${JSON.stringify(assets)};\n` + `
const types = {html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',svg:'image/svg+xml',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp',woff2:'font/woff2',ico:'image/x-icon',json:'application/json'};
export default { async fetch(request, env) {
  const url = new URL(request.url);
  if (url.pathname.startsWith('/api/')) { try { return await handleApi(request, env); } catch { return Response.json({error:'Unable to access the database.'},{status:500}); } }
  const name = url.pathname === '/' ? '/index.html' : url.pathname === '/admin' || url.pathname === '/admin/' ? '/admin.html' : url.pathname;
  const encoded = assets[name]; if (!encoded) return new Response('Not found', {status:404});
  const bytes = Uint8Array.from(atob(encoded), c => c.charCodeAt(0));
  return new Response(bytes, {headers:{'Content-Type':types[name.split('.').pop()] || 'application/octet-stream'}});
}};
`
await mkdir('dist/server', { recursive: true })
await mkdir('dist/.openai', { recursive: true })
await writeFile('dist/server/index.js', source)
await writeFile('dist/.openai/hosting.json', await readFile('.openai/hosting.json'))
