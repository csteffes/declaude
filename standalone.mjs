// Make a portable reading copy without changing what runs on a static host.
import { readFileSync, writeFileSync } from 'node:fs';

const text = path => readFileSync('dist/' + path, 'utf8');
const data = (path, type) => 'data:' + type + ';base64,' + readFileSync('dist/' + path).toString('base64');
const css = text('style.css').replace(/url\((assets\/fonts\/[^)]+)\)/g,
  (_,font) => 'url(' + data(font, 'font/woff2') + ')');
const licenses = ['newsreader','dm-sans','ibm-plex-mono']
  .map(font=>text('assets/fonts/'+font+'-LICENSE.txt')).join('\n');
const html = text('index.html')
  .replace(/<link rel="preload"[^>]+>/g,'')
  .replace('<link rel="stylesheet" href="style.css">',()=>'<style>/*\n'+licenses+'\n*/\n'+css+'</style>')
  .replace(/<script src="(site|embeds).js" defer><\/script>/g,'')
  .replaceAll('assets/mark.svg', data('assets/mark.svg','image/svg+xml'))
  .replace('assets/face-off.webp', data('assets/face-off.webp','image/webp'))
  .replace('research/x-posts.csv" download', data('research/x-posts.csv','text/csv')+'" download="x-posts.csv"')
  .replace('</body>',()=>'<script>\n'+text('site.js')+'\n'+text('embeds.js')+'\n</script></body>');
writeFileSync('Declaude.html',html);
