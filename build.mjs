import {readFileSync as read, writeFileSync as write, cpSync, mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
import {marked} from 'marked';
import {icons as i} from './icons.mjs';

const load = path => read(path,'utf8');
const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const num = n => String(n).padStart(2,'0');
const date = iso => new Date(iso).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
const ext = 'target="_blank" rel="noopener noreferrer"';
const sourceUrl = 'https://www.anthropic.com/company';
const posts = JSON.parse(load('research/x-posts.json'));
const sources = JSON.parse(load('content/sources.json'));
const postMap = new Map(posts.map(post=>[post.post_url,post]));
const sections = ['global-good','light-and-shade','users','safety','simplicity','honesty','mission'];
const cases = ['memphis','surveillance','congress','blackmail-evaluation','authors','distillation','openclaw','pause','pricing','quality','desktop-privacy','pace','gulf-funding'];
const used = new Set();
const references = new Map(Object.keys(sources).map(url=>[url,new Set()]));
const urls = text => [...text.matchAll(/\]\((https:\/\/[^)]+)\)/g)].map(m=>m[1]);
const company = `<a href="${sourceUrl}" ${ext}>Anthropic’s values ${i.external}</a>`;
let caseCount=0;

// The brief owns the evidence and which posts belong together. Adapt its editorial
// notes for a general audience while preserving the original links and caveats.
function forReaders(text){
  return text.replace('Credit the settlement and keep the criticism focused on how Anthropic obtained the copies.', 'The settlement provided compensation. It came years after Anthropic built the library.')
    .replace('The case for calling it a double standard.', 'The double standard.')
    .replace('The limit.', 'What remains unknown.')
    .replace('The Calvin–Amodei exchange below merits a full read. ', '')
    .replace('This is the weakest case for hypocrisy and a useful case for accountability.', 'The repeated gap between internal tests and customer experience is what deserves scrutiny.')
    .replace('Ask which protections apply across borders.', 'Which protections apply across borders?')
    .replace('A second account','A separate account')
    .replace('In January, Claude Code engineer', 'In January 2026, Claude Code engineer');
}
const brief=load('research/anthropic-vs-anthropic.md').split(/^## Sources and verification/m)[0];
const values=brief.split(/^## /m).slice(1).map((chunk,index)=>{
  const [opening,...studies]=chunk.trim().split(/^### /m);
  const [heading,quote,intro]=opening.trim().split(/\n\n/);
  const name=heading.split(' · ')[1], id=sections[index], number=index+1;
  references.get(sourceUrl).add(number);
  const articles=studies.map(study=>{
    const [body,social]=study.split('#### On X');
    const [title,...text]=body.trim().split('\n');
    const related=urls(social).filter(url=>postMap.has(url)).map(url=>{
      const post=postMap.get(url);
      assert.equal(post.value,name);
      assert.equal(post.value_no,number);
      assert(!used.has(url),url);
      used.add(url);
      return post;
    });
    const documents=[...new Set(urls(body).filter(url=>url in sources))];
    for(const url of documents) references.get(url).add(number);
    assert(related.length && documents.length, title);
    const copy=marked.parse(forReaders(text.join('\n'))).replaceAll('<a href=',`<a ${ext} href=`);
    return {title,copy,related,documents,id:cases[caseCount],number:++caseCount};
  });
  return {name,id,number,quote:quote.slice(2).replace(/^“|”$/g,''),intro,articles};
});
assert.equal(values.length,sections.length);
assert.equal(caseCount,cases.length);
assert.equal(used.size,posts.length);
for(const [url,set] of references) assert(set.size, `Unused source ${url}`);

function navLinks() {
  return values.map(({id,number,name})=>`<a href="#${id}"><span>${num(number)}</span>${esc(name)}${i.arrowRight}</a>`).join('\n');
}
function permalink(id,name) {
  return `<button type="button" class="button-icon permalink" data-permalink="${id}" title="Copy link" aria-label="Copy link to ${esc(name)}">${i.link}</button>`;
}
function postCard(p) {
  const id=p.post_url.split('/').at(-1);
  return `<figure class="post" data-tweet-id="${id}" id="post-${id}">
    <div class="tweet-slot"></div>
    <div class="tweet-fallback">
      <div class="attribution"><div><b>${esc(p.author)}</b><span>@${esc(p.handle)}</span></div>
        <a href="${esc(p.post_url)}" ${ext} aria-label="Open @${esc(p.handle)} post on X">${i.x}</a>
      </div>
      <blockquote${p.handle==='WildVariable01'?' lang="zh"':''}>“${esc(p.excerpt)}”</blockquote>
      <div class="post-time"><time datetime="${p.date_utc}">${date(p.date_utc)}</time><span>Excerpt</span></div>
    </div>
    <figcaption>
      <div class="post-role">${esc(p.role)}</div>
      <p>${esc(p.context)}</p>
      <div class="post-links"><a href="${esc(p.post_url)}" ${ext}>Original on X ${i.external}</a><a href="${esc(p.verification_url)}" ${ext}>Source copy ${i.external}</a></div>
    </figcaption>
  </figure>`;
}
function studyMarkup(study) {
  const {title,copy,related,documents,id,number}=study;
  const track=id+'-posts';
  return `<article class="case" id="${id}" aria-labelledby="${id}-title">
    <div class="row"><span class="label case-no">Case ${num(number)}</span>${permalink(id,title)}</div>
    <h3 id="${id}-title">${esc(title)}</h3>
    <div class="prose">${copy}</div>
    <div class="discussion" role="region" aria-label="Posts about ${esc(title)}">
      <div class="row social-bar">
        <h4>${i.x} On the record</h4>
        <div class="controls">
          <span class="post-count" aria-live="polite">${related.length} posts</span>
          <button class="button-icon prev" aria-label="Previous post" aria-controls="${track}" disabled>${i.left}</button>
          <button class="button-icon next" aria-label="Next post" aria-controls="${track}">${i.right}</button>
        </div>
      </div>
      <div id="${track}" class="post-track">${related.map(postCard).join('')}</div>
    </div>
    <details class="citations">
      <summary>${i.folder} Case sources <span>${documents.length}</span>${i.chevron}</summary>
      ${documents.map(u=>sourceRow(u,sources[u])).join('')}
    </details>
  </article>`;
}
function valueMarkup(v) {
  return `<section id="${v.id}" class="value" aria-labelledby="${v.id}-title">
    <div class="value-head">
      <div class="row">
        <div class="label value-no">Value ${num(v.number)} <span>/ 07</span></div>
        ${permalink(v.id,v.name)}
      </div>
      <h2 id="${v.id}-title">${esc(v.name)}</h2>
      <figure class="statement">
        <span class="open-quote" aria-hidden="true">“</span>
        <div><blockquote>${esc(v.quote)}”</blockquote>
        <figcaption>${company}</figcaption></div>
      </figure>
      <p class="value-intro">${esc(v.intro)}</p>
    </div>
    ${v.articles.map(studyMarkup).join('')}
  </section>`;
}
function sourceRow(url,doc){
  const info=[doc.publisher,doc.category,doc.date && date(doc.date)].filter(Boolean).join(' · ');
  return `<a class="doc" href="${esc(url)}" ${ext}><div><strong>${esc(doc.title)}</strong><span>${esc(info)}</span></div>${i.external}</a>`;
}
function receipts(){
  const docs=Object.entries(sources).map(([url,s])=>`<div class="receipt" data-type="${s.category}" data-values="${[...references.get(url)].join(' ')}">${sourceRow(url,s)}</div>`);
  const tweets=posts.map(p=>`<div class="receipt" data-type="X posts" data-values="${p.value_no}">
    <a class="doc" href="${esc(p.post_url)}" ${ext}><div><strong>${esc(p.author)} · @${esc(p.handle)}</strong>
    <span>${esc(p.role)} · X · ${date(p.date_utc)}</span><p>“${esc(p.excerpt)}”</p></div>${i.external}</a>
    <div class="post-links"><a href="#post-${p.post_url.split('/').at(-1)}">Read in context ${i.arrowRight}</a><a href="${esc(p.verification_url)}" ${ext}>Source copy ${i.external}</a></div>
  </div>`);
  return docs.concat(tweets).join('\n');
}
const vars={
  ...i,brand:'<a class="brand" href="#top" aria-label="Declaude home"><img width="32" height="32" alt="" src="assets/mark.svg">Declaude</a>',
  links:navLinks(), caseCount, postCount:posts.length, sourceCount:references.size, sections:values.map(valueMarkup).join('\n'),
  options:values.map(v=>`<option value="${v.number}">${num(v.number)} · ${esc(v.name)}</option>`).join(''),
  directory:receipts(),dismiss:`<button type="button" class="dismiss button-icon" aria-label="Close">${i.close}</button>`
};
const html=load('template.html').replace(/{{(\w+)}}/g,(_,key)=>{
  assert(Object.hasOwn(vars,key),key);
  return vars[key];
});
for (const u of new Set(urls(brief))) assert(html.includes('href="'+esc(u)+'"'),`Missing receipt ${u}`);
write('index.html',html);
mkdirSync('dist',{recursive:true});
for(const file of ['index.html','style.css','site.js','embeds.js','assets','research/x-posts.csv']) {
  cpSync(file,'dist/'+file,{recursive:true});
}
console.log(`Built ${values.length} values, ${caseCount} cases, ${used.size} posts, ${references.size} documents.`);
