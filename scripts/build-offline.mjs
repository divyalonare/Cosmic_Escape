import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

// Generate a new worker when either the game or the caching logic changes.
const worker = readFileSync('scripts/offline-worker.js', 'utf8');
const files = readdirSync('www', {recursive:true}).map(name=>name.replaceAll('\\','/'))
  .filter(name=>/\.(js|css|html|png|mp3|woff2?|webmanifest|svg|webp|json)$/.test(name)
    && name !== 'sw.js' && name !== 'assets/cosmic-escape.png').sort();
const resources = files.map(name=>['/'+name, 'sha256-'+createHash('sha256').update(readFileSync('www/'+name)).digest('base64')]);
const list=JSON.stringify(resources);
const version=createHash('sha256').update(list).update(worker).digest('hex').slice(0,20);
writeFileSync('www/sw.js', 'const VERSION="'+version+'";\nconst RESOURCES='+list+';\n'+worker);
console.log('Offline bundle',version,resources.length,'files');
