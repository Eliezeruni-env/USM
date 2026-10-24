const fs = require('fs');
const path = require('path');

const targets = [
  path.resolve(__dirname, '../../../CuadreEnv-web/src/assets/sw.js'),
  path.resolve(__dirname, '../../../CuadreEnv-web/src/sw.js')
];

for (const target of targets) {
  if (!fs.existsSync(target)) {
    console.log('Not found:', target);
    continue;
  }
  let code = fs.readFileSync(target, 'utf8');

  // Replace fetch event listener beginning
  code = code.replace(
    /self\.addEventListener\('fetch',\s*\((?:event|e)\)\s*=>\s*\{[\s\S]*?const url = new URL\((?:event|e)\.request\.url\);/,
    `self.addEventListener('fetch', (event) => {
  // Ignorar peticiones no-HTTP(S) o que no sean GET (como chrome-extension://, moz-extension://)
  if (!event.request || event.request.method !== 'GET') return;
  if (!event.request.url.startsWith('http://') && !event.request.url.startsWith('https://')) return;

  const url = new URL(event.request.url);
  if (!url.protocol.startsWith('http')) return;`
  );

  // Wrap all cache.put with .catch(() => {})
  code = code.replace(/cache\.put\(event\.request,\s*([^)]+)\);/g, 'cache.put(event.request, $1).catch(() => {});');

  fs.writeFileSync(target, code, 'utf8');
  console.log('Successfully updated:', target);
}
