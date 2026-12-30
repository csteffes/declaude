"use strict";

const pageSize = 20;
const $ = selector => document.querySelector(selector);
const categories = {
  media: "Media donations",
  nonprofits: "Nonprofit giving",
  politics: "Political contributions",
  "business-formations": "Business formations",
};
const statuses = {paid: "Paid", committed: "Committed", disclosed: "Reported", refund: "Refund", formed: "Formed"};
const paths = {
  search: "M21 21l-5-5 M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0Z",
  filters: "M3 7h4m4 0h10M3 17h10m4 0h4 M11 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0Zm6 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z",
  down: "m6 9 6 6 6-6", arrow: "M4 12h16m-6-6 6 6-6 6", back: "M20 12H4m6-6-6 6 6 6",
  external: "M6 18 18 6M7 6h11v11", sort: "M6 4v16m-4-4 4 4 4-4 M14 8l4-4 4 4m-4-4v16",
  feed: "M8 5h13M8 12h13M8 19h13 M3 5h.5 M3 12h.5 M3 19h.5",
  directory: "M16 20v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M13 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0Zm4-3a3.6 3.6 0 0 1 0 7m1 3a5 5 0 0 1 4 5v1",
  media: "M6 4h15v14a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8h4M4 20a2 2 0 0 0 2-2V4m4 4h7m-7 4h7m-7 4h4",
  nonprofits: "M12 20 4 12C-2 5 7 0 12 6c5-6 14-1 8 6Z",
  politics: "m3 9 9-6 9 6H3Zm0 12h18M5 18h14M7 9v9m5-9v9m5-9v9",
  "business-formations": "M4 21V3h11v18M3 21h18M8 7h3M8 11h3m-3 4h3m4-6 5 2v10",
};
const icon = key => `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[key]}"/></svg>`;
const h = x => String(x ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fold = x => x.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const list = values => [...new Set(values)].sort((a,b) => a.localeCompare(b, "en"));
const count = (n, label) => `${n.toLocaleString("en")} ${label}${n === 1 ? "" : "s"}`;
const names = new Intl.DisplayNames(["en"], {type:"region"});
const country = code => names.of(code);
const formatDate = s => s.length === 4 ? s : new Date(s + (s.length === 7 ? "-01" : "") + "T00:00:00Z")
  .toLocaleDateString("en-US", {year:"numeric", month:"short", day:s.length === 7 ? undefined : "numeric", timeZone:"UTC"});
const fmt = (value, currency) => new Intl.NumberFormat("en-US", {
  style:"currency", currency, currencyDisplay:"code", minimumFractionDigits:0, maximumFractionDigits:4,
}).format(value);

let db, people, directory, events, links, countries, params, profile, isDirectory;
const get = key => params.get(key) || "";
const personURL = id => "?stakeholder=" + encodeURIComponent(id);
const personLink = id => `<a data-route href="${personURL(id)}">${h(people[id].name)}</a>`;
function route(changes) {
  const p = new URLSearchParams(params);
  for (const [k,v] of Object.entries(changes)) v ? p.set(k,v) : p.delete(k);
  return "?" + p;
}
function citations(ids) {
  return `<ul class="citations">${ids.map(id => {
    const s = db.sources[id];
    return `<li><a href="${h(s.url)}" target="_blank" rel="noopener noreferrer">${h(s.title)}${icon("external")}</a> · ${h(s.publisher)}${s.date ? " · " + h(s.date) : ""}</li>`;
  }).join("")}</ul>`;
}

function index(data) {
  db = data;
  people = db.stakeholders;
  directory = Object.values(people).sort((a,b) => a.name.localeCompare(b.name, "en"));
  countries = new Set(db.events.map(e => e.country));
  links = db.relationships;
  for (const p of directory) {
    p.search = fold([p.name, ...p.aliases, ...p.roles].join(" "));
    p.connected = links.filter(l => [l.from_id,l.to_id].includes(p.id));
    p.records = [];
  }
  events = db.events;
  for (const e of events) {
    // One public record. Only documented, directed relationships can add profile views.
    e.related = links.filter(l => l.show_activity && l.to_id === e.actor_id &&
      (!l.start || l.start <= e.date) && (!l.end || l.end >= e.date.slice(0,l.end.length)));
    e.profiles = [e.actor_id, ...e.related.map(l => l.from_id)];
    e.profiles.forEach(id => people[id].records.push(e));
    e.search = fold([e.recipient, e.title, e.detail, e.record_id, ...e.profiles.map(id => people[id].search)].join(" "));
  }
}

function mapGraphic() {
  const paths = Object.entries(world).map(([code,points]) => {
    const dots = [];
    for (let i=0; i<points.length; i+=2) dots.push(`M${points[i]} ${points[i+1]}h.01`);
    return `<path stroke="${countries.has(code) ? "#1656c2" : "#cbd3df"}" d="${dots.join("")}"/>`;
  });
  return `<svg class="map" aria-hidden="true" viewBox="-2 -1 106 43" stroke-linecap="round" stroke-width=".68">${paths.join("")}</svg>`;
}

function hero() {
  return `<div class="hero">
    <div>
      <h1>Stakeholder Activity</h1>
      <p>Follow donations, political contributions and business formations by Anthropic stakeholders and their organizations since January 2024.</p>
      <div class="meta">Updated ${db.updated ? formatDate(db.updated) : "—"} <span>·</span> <a href="/activity/methodology/">Sources &amp; methodology</a></div>
    </div>
    <figure>${mapGraphic()}<figcaption>Activity in ${countries.size} countries</figcaption></figure>
  </div>`;
}

function annual(records) {
  const totals = new Map();
  for (const e of records) {
    if (!["paid","refund"].includes(e.status) || !e.amount) continue;
    const key = [e.date.slice(0,4),e.category,e.actor_id,e.currency,e.status].join("|");
    // Fixed precision avoids rounding drift when summing payments.
    const [whole,fraction=""] = e.amount.split(".");
    const value = BigInt(whole + fraction.padEnd(4,"0"));
    totals.set(key, (totals.get(key) || 0n) + value);
  }
  return `<details><summary>Annual totals</summary>
    <p>All years, before filters. Payments and refunds are shown separately by actor and currency. Commitments and other disclosures are excluded.</p>
    ${totals.size ? `<div class="table-wrap"><table><thead><tr><th>Year</th><th>Actor</th><th>Category</th><th>Amount</th></tr></thead><tbody>` +
      [...totals.keys()].sort().reverse().map(key => {
        const [year,cat,actor,currency,status] = key.split("|");
        const value = String(totals.get(key)).padStart(5,"0");
        return `<tr><td>${year}</td><td>${personLink(actor)}</td><td>${categories[cat]}</td><td>${fmt(value.slice(0,-4)+"."+value.slice(-4), currency)} ${statuses[status].toLowerCase()}</td></tr>`;
      }).join("") + "</tbody></table></div>" : "<p>No itemized payments or refunds with disclosed amounts.</p>"}
  </details>`;
}

function coverage(p) {
  const checks = db.coverage.filter(c => c.stakeholder_id === p.id);
  for (const e of p.records.filter(e => e.actor_id===p.id)) {
    if (!checks.some(c => c.country === e.country && c.category === e.category)) {
      checks.push({country:e.country,category:e.category,status:"record added",checked:e.published});
    }
  }
  return `<details><summary>Research coverage</summary><p>Direct activity only. Research is pending in unlisted jurisdictions.</p>
    ${Object.entries(categories).map(([key,label]) => {
      const group = checks.filter(c => c.category === key);
      return `<p><strong>${label}</strong> · ${group.map(c => `${country(c.country)} (${c.status}, ${formatDate(c.checked)})`).join(", ") || "Research pending"}</p>`;
    }).join("")}</details>`;
}

function profileHeader(p) {
  return `<div class="profile">
    <a data-route class="return" href="?view=stakeholders">${icon("back")}All stakeholders</a>
    <h1>${h(p.name)}</h1>
    <div class="role">${h(p.roles.join(" · "))}</div>
    <p>${h(p.summary)}</p>
    <details><summary>Connection sources (${p.source_ids.length})</summary>${citations(p.source_ids)}</details>
    ${p.connected.length ? `<div class="connections"><strong>Related profiles</strong> ${p.connected.map(l => {
      const other = p.id === l.from_id ? l.to_id : l.from_id;
      const source = db.sources[l.source_ids[0]];
      return `<div>${personLink(other)} <span>· ${h(l.relationship)}${l.start || l.end ? ` (${h(l.start)}–${h(l.end)})` : ""}</span> <a href="${h(source.url)}" target="_blank" rel="noopener noreferrer" aria-label="Relationship evidence for ${h(people[other].name)}">${icon("external")}</a></div>`;
    }).join("")}</div>` : ""}
    ${p.records.some(e => e.actor_id !== p.id) ? "<p>Related activity belongs to the named organization. A connection alone does not establish personal involvement in a transaction.</p>" : ""}
    ${p.records.length ? annual(p.records) : ""}${coverage(p)}
  </div>`;
}

function select(key, options, label, placeholder) {
  const entries = Object.entries(options);
  if (placeholder) entries.unshift(["",placeholder]);
  return `<label class="select"><span class="sr-only">${label}</span><select name="${key}">
    ${entries.map(([v,name]) => `<option value="${h(v)}" ${get(key)===v ? "selected" : ""}>${h(name)}</option>`).join("")}
    </select>${icon("down")}</label>`;
}
const advanced = ["from","to","min","max","currency","status"];
function controls() {
  const filterCount = advanced.filter(k => get(k)).length;
  const all = [...countries].sort((a,b) => country(a).localeCompare(country(b)));
  const choices = values => Object.fromEntries(values.map(v => [v,v]));
  const input = (key,type,label) => `<label>${label}<input name="${key}" type="${type}" value="${h(get(key))}" min="${type==="date" ? db.since : "0"}" ${type==="number" ? 'step="any" placeholder="Any"' : ""}></label>`;
  const searchLabel = isDirectory ? "Search names, aliases or roles" : "Search stakeholders, recipients or activities";
  return `<form id="search" role="search"><div class="toolbar">
    <label class="query">${icon("search")}<input name="q" type="search" autocomplete="off" placeholder="${searchLabel}" aria-label="${searchLabel}" value="${h(get("q"))}"></label>
    ${isDirectory ? select("kind",{person:"People",organization:"Organizations"},"Type","All types") +
      select("role",choices(list(directory.flatMap(p => p.roles))),"Role","All roles") +
      select("has", {yes:"With records",no:"Without records"},"Activity","Any activity") :
      select("category",categories,"Category","All categories") +
      select("country",Object.fromEntries(all.map(code => [code,country(code)])),"Country","All countries") +
      `<button type="button" id="more" aria-expanded="${!!filterCount}" aria-controls="extra">${icon("filters")}Filters<span>${filterCount || ""}</span></button>`}
  </div>
  ${isDirectory ? "" : `<div id="extra" ${filterCount ? "" : "hidden"}>
    ${input("from","date","From")}${input("to","date","Through")}
    ${input("min","number","Min. amount")}${input("max","number","Max. amount")}
    <div>Currency${select("currency",choices(list(events.map(e=>e.currency).filter(Boolean))),"Currency","All currencies")}</div>
    <div>Status${select("status",statuses,"Status","All statuses")}</div>
    <p>Amounts use original currencies. A date range includes records with overlapping months or years.</p>
  </div>`}</form>`;
}

function tabs() {
  if (profile) {
    const direct = profile.records.filter(e => e.actor_id===profile.id).length;
    return [["","All activity",profile.records.length],["direct","Direct",direct],["related","Related",profile.records.length-direct]]
      .map(([v,label,n]) => `<a data-route href="${h(route({scope:v,page:null}))}" ${get("scope")===v?'aria-current="page"':""}>${label}<span>${n}</span></a>`).join("");
  }
  return `<a data-route href="?" ${isDirectory?"":'aria-current="page"'}>${icon("feed")}Activity feed<span>${events.length}</span></a>
    <a data-route href="?view=stakeholders" ${isDirectory?'aria-current="page"':""}>${icon("directory")}All stakeholders<span>${directory.length}</span></a>`;
}

function lineItem(e) {
  const source = db.sources[e.source_ids[0]];
  const s = people[e.actor_id];
  const related = profile && profile.id !== s.id;
  const kind = categories[e.category];
  const label = e.category === "business-formations" ? "Company or organization" : "Recipient";
  const paid = e.amount ? fmt(e.amount, e.currency) : e.status === "formed" ? "" : "Amount undisclosed";
  return `<article class="entry ${e.category}" id="${e.id}">
    <div class="when"><time datetime="${e.date}">${formatDate(e.date)}</time><span>${country(e.country)}</span></div>
    <div class="subject">
      <div class="type-icon">${icon(e.category)}</div>
      <div class="copy">
        <div class="type">${kind}${e.also_nonprofit ? " · Nonprofit" : ""}${related ? " · Related activity" : ""}</div>
        <h2>${personLink(s.id)}${s.name===e.recipient ? "" : ` ${icon("arrow")} <span class="sr-only">${label} </span>${h(e.recipient)}`}</h2>
        <p>${h(e.title)}</p>
        <details ${get("record")===e.id?"open":""}>
          <summary>Details</summary>
          <p>${h(e.detail)}</p>
          ${e.related.length ? `<p>Related profiles · ${e.related.map(l=>personLink(l.from_id)).join(", ")}</p>` : ""}
          ${e.record_id ? `<p>Record ID · ${h(e.record_id)}</p>` : ""}
          ${citations(e.source_ids)}
          <p class="event-meta">Added ${formatDate(e.published)} · <a href="?record=${e.id}" data-route>Permanent link</a></p>
        </details>
      </div>
    </div>
    <div class="money">${paid ? `<strong>${h(paid)}</strong>` : ""}<span>${statuses[e.status]}</span></div>
    <a class="source" href="${h(source.url)}" target="_blank" rel="noopener noreferrer" title="${h(source.publisher)}" aria-label="Source for ${h(e.recipient)} from ${h(source.publisher)}">Source${icon("external")}</a>
  </article>`;
}
function personRow(p) {
  const n = p.records.length;
  return `<a class="person" data-route href="${personURL(p.id)}">
    <div><strong>${h(p.name)}</strong><small>${p.kind==="person" ? "Person" : "Organization"}</small></div>
    <span>${h(p.roles.join(" · "))}</span><small>${n ? count(n,"record") : statusText(p)}</small>${icon("arrow")}</a>`;
}
function statusText(p) {
  return db.coverage.some(c => c.stakeholder_id === p.id && c.status==="reviewed") ? "No verified activity found" : "Research pending";
}
function match(e,query) {
  const prefix = e.date.length;
  return (!query || e.search.includes(query)) &&
    (!get("scope") || (get("scope")==="direct" ? e.actor_id===profile.id : e.actor_id!==profile.id)) &&
    (!get("country") || e.country===get("country")) &&
    (!get("category") || e.category===get("category") || (get("category")==="nonprofits" && e.also_nonprofit)) &&
    (!get("from") || e.date >= get("from").slice(0,prefix)) &&
    (!get("to") || e.date <= get("to").slice(0,prefix)) &&
    (!get("min") || (e.amount && Number(e.amount)>=Number(get("min")))) &&
    (!get("max") || (e.amount && Number(e.amount)<=Number(get("max")))) &&
    (!get("currency") || e.currency===get("currency")) &&
    (!get("status") || e.status===get("status"));
}
function order(a,b) {
  const chronological = get("sort")==="oldest" ? 1 : -1;
  const published = !get("sort") ? b.published.localeCompare(a.published) : 0;
  return published || chronological*a.date.localeCompare(b.date) || a.id.localeCompare(b.id);
}
function pagination(n,page) {
  if (n<2) return "";
  const next = i => h(route({page:i===1?null:i}));
  return `<nav class="pages" aria-label="Pages">
    ${page>1?`<a href="${next(page-1)}" data-route>${icon("back")}Previous</a>`:"<span></span>"}
    <span>Page ${page} of ${n}</span>
    ${page<n?`<a href="${next(page+1)}" data-route>Next${icon("arrow")}</a>`:"<span></span>"}</nav>`;
}
function results() {
  const query = fold(get("q").trim());
  let rows;
  if (isDirectory) {
    rows = directory.filter(p => p.search.includes(query) &&
      (!get("kind") || get("kind")===p.kind) && (!get("role") || p.roles.includes(get("role"))) &&
      (!get("has") || (get("has")==="yes")===!!p.records.length));
  } else {
    rows = (profile ? profile.records : events).filter(e => match(e,query)).sort(order);
  }
  const invalid = (get("from") && get("to") && get("from")>get("to")) ||
    (get("max") && get("min") && Number(get("max"))<Number(get("min")));
  if (invalid) rows=[];
  const pages = Math.ceil(rows.length/pageSize);
  const page = Math.max(1, Math.min(pages, parseInt(get("page"),10) || 1));
  const filtered = [...advanced,"q","category","country","kind","role","has","scope"].some(get);
  const reset = profile ? personURL(profile.id) : isDirectory ? "?view=stakeholders" : "?";
  const total = count(rows.length,isDirectory?"stakeholder":"record");
  const empty = invalid ? "Check the date and amount ranges." :
    (profile && !profile.records.length && !filtered) ? statusText(profile)+". No records have been published for this profile." :
    "No matches. Try a different name or remove a filter.";
  $("#results").innerHTML = `<div class="results-bar">
    <div><span role="status">${total}</span>${filtered ? `<a data-route href="${reset}">Clear filters</a>` : ""}</div>
    ${isDirectory ? "<span>Name, A–Z</span>" : `<div class="order">${icon("sort")}${select("sort",{"":"Recently added",date:"Newest activity",oldest:"Oldest activity"},"Sort records")}</div>`}
    </div>
    ${rows.length ? rows.slice((page-1)*pageSize,page*pageSize).map(isDirectory?personRow:lineItem).join("") : `<div class="empty">${h(empty)}</div>`}
    ${pagination(pages,page)}`;
  if ($("#more")) $("#more span").textContent=advanced.filter(k=>get(k)).length || "";
}
function render() {
  params = new URLSearchParams(location.search);
  profile = Object.hasOwn(people,get("stakeholder")) ? people[get("stakeholder")] : null;
  isDirectory = !profile && get("view")==="stakeholders";
  if (!profile || !["direct","related"].includes(get("scope"))) params.delete("scope");
  document.title = (profile ? profile.name + " — " : isDirectory ? "All stakeholders — " : "") + "Stakeholder Activity — Effective Authoritarianism";
  if (get("record") || (get("stakeholder") && !profile)) {
    const e = events.find(e=>e.id===get("record"));
    $("#intro").innerHTML = `<div class="profile"><a data-route class="return" href="?">${icon("back")}Activity feed</a><h1>${e?"Activity record":"Record unavailable"}</h1></div>`;
    $("#views").innerHTML = $("#controls").innerHTML = "";
    $("#results").innerHTML = e ? lineItem(e) : '<a data-route href="?view=stakeholders">Browse all stakeholders</a>';
    return;
  }
  $("#intro").innerHTML = profile ? profileHeader(profile) : hero();
  $("#views").innerHTML = tabs();
  $("#controls").innerHTML = controls();
  results();
}

function navigate(target, top) {
  history.pushState(null,"",target);
  render();
  const region = top ? $("#main") : $("#views");
  region.setAttribute("tabindex","-1");
  region.focus({preventScroll:true});
  region.scrollIntoView({block:"start"});
}
function change(field, typing) {
  const value = field.value;
  const url = route({[field.name]:value, page:null});
  if (typing) history.replaceState(null,"",url);
  else history.pushState(null,"",url);
  params = new URLSearchParams(location.search);
  results();
  if (field.name==="sort") $('select[name="sort"]').focus({preventScroll:true});
}
async function start() {
  const response = await fetch("/exports/activity.json");
  if (!response.ok) throw Error("Data unavailable");
  index(await response.json());
  render();
  window.addEventListener("popstate", render);
  $("#main").addEventListener("click", event => {
    const a = event.target.closest("a[data-route]");
    if (a && !(event.ctrlKey || event.shiftKey || event.metaKey || event.altKey || event.button)) {
      event.preventDefault();
      navigate(a.href,!a.closest(".pages,#views,.results-bar") || !!profile && !a.href.includes("stakeholder="));
    } else if (event.target.closest("#more")) {
      const extra = $("#extra");
      extra.hidden = !extra.hidden;
      $("#more").setAttribute("aria-expanded",String(!extra.hidden));
    }
  });
  $("#controls").addEventListener("submit",ev=>ev.preventDefault());
  $("#controls").addEventListener("input",ev=>{
    if (["search","number"].includes(ev.target.type)) change(ev.target,true);
  });
  $("#main").addEventListener("change",ev=>{
    if (ev.target.matches('select,input[type="date"]')) change(ev.target,false);
  });
}
start().catch(error => {
  console.error(error);
  $("#results").innerHTML = '<p role="alert">Activity could not be loaded. <a href="">Try again</a> or <a href="/exports/activity.json">open the data</a>.</p>';
});
