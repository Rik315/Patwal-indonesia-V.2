const fs = require('node:fs'),
  http = require('node:http'),
  path = require('node:path')
const api = require('./board.cjs').createBoard()
const port = Number(process.env.PORT || 4178)
const types = {
  html: 'text/html',
  js: 'text/javascript',
  css: 'text/css',
  woff2: 'font/woff2',
  wasm: 'application/wasm',
  glb: 'model/gltf-binary',
}
const root = path.join(__dirname, 'dist')
http
  .createServer((req, res) =>
    api(req, res, () => {
      const file = new URL(req.url, 'http://localhost').pathname.slice(1) || 'index.html'
      const type = types[path.extname(file).slice(1)]
      if (!type || !/^(index\.html|assets\/[\w.-]+)$/.test(file) || !fs.existsSync(path.join(root, file)))
        return res.writeHead(404).end()
      res.setHeader('Content-Type', type)
      fs.createReadStream(path.join(root, file)).pipe(res)
    }),
  )
  .listen(port, process.env.HOST || '127.0.0.1', () => console.log('Patwal • ' + port))
