// Optional local handoff. The hosted build keeps its small, separate assets.
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'
import { readFileSync, writeFileSync } from 'node:fs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(__dirname, '..')

const { output } = await build({
  build: {
    write: false,
    rollupOptions: {
      input: path.resolve(root, 'index.html'),
      output: { inlineDynamicImports: true },
    },
  },
})
const asset = suffix => output.find(entry => entry.fileName.endsWith(suffix))
const data = (bytes, mime) => 'data:' + mime + ';base64,' + Buffer.from(bytes).toString('base64')
const font = data(asset('.woff2').source, 'font/woff2')
const css = asset('.css').source.replace(/url\(\/?assets\/[^)]*.woff2\)/g, () => 'url(' + font + ')')
const js = asset('.js').code.replaceAll('</script', '<\\/script')

const html = asset('.html').source
  .replace(/<script type="module"[^>]+><\/script>/, () => '<script type="module">' + js + '</script>')
  .replace(/<link rel="stylesheet"[^>]+>/, () => '<style>' + css + '</style>')
  .replace(/src="(\/images\/[^"]+\.webp)"/g, (_, name) =>
    'src="' + data(readFileSync(path.join(root, 'public', name)), 'image/webp') + '"')

const licenses = readFileSync(path.join(root, 'public/third-party-licenses.txt'), 'utf8')
writeFileSync(path.join(root, 'Brisbane-preview.html'), html + '\n<!--\n' + licenses + '\n-->')
