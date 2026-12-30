import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = path=>readFileSync(path,'utf8');
const html = read('dist/index.html');

test('all values, cases and deep links are present and unambiguous',()=>{
  const ids = Array.from(html.matchAll(/\sid="([^"]+)"/g), m=>m[1]);
  assert.equal(new Set(ids).size,ids.length);
  for(const [,id] of html.matchAll(/(?:href="#|aria-controls="|data-permalink="|aria-labelledby=")([^"]+)"/g)) {
    assert(ids.includes(id),'Missing target '+id);
  }
  assert.equal((html.match(/class="value"/g)||[]).length,7);
  assert.equal((html.match(/class="case"/g)||[]).length,13);
});

test('each X ID has one embedding target, excerpt and source copy',()=>{
  const rows=JSON.parse(read('research/x-posts.json'));
  assert.equal(rows.length,36);
  for(const row of rows) {
    const id=row.post_url.split('/').at(-1);
    assert.match(id,/^\d+$/);
    const matches=html.split('data-tweet-id="'+id+'"');
    assert.equal(matches.length,2,'Expected one embed for '+id);
    const card=matches[1].split('</figure>')[0];
    assert(card.includes('class="tweet-slot"') && card.includes('class="tweet-fallback"'));
    assert(card.includes(row.post_url) && card.includes(row.verification_url));
  }
});

test('embed loader targets post cards and keeps the diagnostic view',()=>{
  const embeds=read('embeds.js');
  assert(embeds.includes('https://platform.twitter.com/widgets.js'));
  assert(embeds.includes('figure.post[data-tweet-id]'));
  assert(embeds.includes("check-embeds') === '1'") || embeds.includes('check-embeds') );
  assert(embeds.includes('createTweet'));
  assert(html.includes('embeds.js'));
});

test('all documents are indexed and the brief is fully sourced',()=>{
  const sources=JSON.parse(read('content/sources.json'));
  assert.equal(Object.keys(sources).length,47);
  for(const url of Object.keys(sources)) assert(html.includes('href="'+url+'"'));
  for (const [,url] of read('research/anthropic-vs-anthropic.md').matchAll(/\]\((https:\/\/[^)]+)\)/g)) {
    assert(html.includes('href="'+url+'"'),'Missing '+url);
  }
  assert.equal((html.match(/class="receipt"/g)||[]).length,83);
});
