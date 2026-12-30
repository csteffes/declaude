import { observePosts } from "./embeds.js";

const state = {
  data: null,
  index: -1,
};

const els = {
  bar: document.getElementById("value-bar"),
  scrollLeft: document.getElementById("scroll-left"),
  scrollRight: document.getElementById("scroll-right"),
  values: document.getElementById("values"),
  exampleTemplate: document.getElementById("example-template"),
  panels: document.getElementById("value-panels"),
  comparison: document.querySelector(".comparison"),
  postTemplate: document.getElementById("post-template"),
  sayHeading: document.getElementById("say-heading"),
  sayText: document.getElementById("say-text"),
  doExamples: document.getElementById("do-examples"),
  doGap: document.getElementById("do-gap"),
  navToggle: document.querySelector(".nav-toggle"),
  nav: document.getElementById("site-nav"),
};

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const narrowIndex = window.matchMedia("(max-width: 519px)");

function setText(id, value) {
  const node = document.getElementById(id);
  if (node) node.textContent = value;
}

function scrollBehavior() {
  return reduceMotion.matches ? "auto" : "smooth";
}

function renderOverview(data) {
  setText("headline", data.introduction.headline);
  setText("intro-body", data.introduction.body);
  renderPrinciples(data.principles);
  setText("checked", data.site.checked);
  setText("mission-label", data.mission.eyebrow);
  setText("mission-text", data.mission.headline);
  setText("mission-note", data.mission.note);
  document.getElementById("values-source").href = data.valuesSourceUrl;
  const source = document.getElementById("mission-source");
  source.href = data.mission.sourceUrl;
  source.textContent = data.mission.sourceLabel;
}

function renderPrinciples({ heading, lead, paragraphs, items }) {
  setText("about-heading", heading);
  setText("about-lead", lead);
  const text = document.getElementById("about-text");
  const list = document.getElementById("principles");
  for (const paragraph of paragraphs) {
    const p = document.createElement("p");
    p.textContent = paragraph;
    text.append(p);
  }
  for (const { name, statement } of items) {
    const row = document.createElement("div");
    const term = document.createElement("dt");
    term.textContent = name;
    const definition = document.createElement("dd");
    definition.textContent = statement;
    row.append(term, definition);
    list.append(row);
  }
}

function renderBar(values) {
  els.bar.innerHTML = "";
  values.forEach((value, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.setAttribute("role", "tab");
    button.id = `tab-${value.id}`;
    button.setAttribute("aria-controls", "value-panels");
    const number = document.createElement("span");
    number.setAttribute("aria-hidden", "true");
    number.textContent = String(index + 1).padStart(2, "0");
    button.append(number, value.short);
    button.addEventListener("click", () => activateTab(index));
    els.bar.appendChild(button);
  });
}

function appendLinkedText(parent, text) {
  const pattern = /\[([^\]]+)\]\((https?:[^)\s]+)\)/g;
  let lastIndex = 0;
  let match = pattern.exec(text);
  while (match) {
    if (match.index > lastIndex) {
      parent.appendChild(document.createTextNode(text.slice(lastIndex, match.index)));
    }
    const link = document.createElement("a");
    link.href = match[2];
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = match[1];
    parent.appendChild(link);
    lastIndex = match.index + match[0].length;
    match = pattern.exec(text);
  }
  if (lastIndex < text.length) {
    parent.appendChild(document.createTextNode(text.slice(lastIndex)));
  }
}

const postDate = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

function renderPosts(example) {
  const row = document.createElement("section");
  row.className = "posts";
  row.setAttribute("aria-label", `On X: ${example.title}`);
  const heading = document.createElement("h3");
  heading.textContent = "On X";
  row.append(heading);
  for (const post of example.posts) {
    const card = els.postTemplate.content.firstElementChild.cloneNode(true);
    if (post.preview) card.dataset.preview = post.preview;
    card.dataset.tweetId = new URL(post.url).pathname.split("/").pop();
    card.querySelector("strong").textContent = post.author;
    const date = card.querySelector("time");
    date.dateTime = post.date;
    date.textContent = postDate.format(new Date(post.date));
    const link = card.querySelector("a");
    link.href = post.url;
    link.setAttribute("aria-label", `Original post by ${post.author} on X`);
    card.querySelector("p").textContent = post.context;
    card.querySelector("blockquote").textContent = post.excerpt;
    row.append(card);
  }
  return row;
}

function renderExamples(value) {
  els.panels.replaceChildren(els.comparison);
  els.doExamples.replaceChildren();
  els.doGap.hidden = true;
  els.doGap.textContent = "";

  if (!value.examples.length) {
    els.doGap.hidden = false;
    els.doGap.textContent =
      value.gap || "No well-supported counterexample is listed for this value.";
    return;
  }

  value.examples.forEach((example, index) => {
    const article = els.exampleTemplate.content.firstElementChild.cloneNode(true);
    article.querySelector("h3").textContent = example.title;
    article.querySelector(".takeaway").textContent = example.takeaway;
    article.querySelector(".status").textContent = example.status;
    article.querySelector(".why-it-matters p").textContent = example.whyItMatters;

    const sources = article.querySelector(".source-links");
    for (const source of example.sources) {
      const item = document.createElement("li");
      const link = document.createElement("a");
      link.href = source.url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.className = "external";
      link.textContent = source.chip;
      link.setAttribute("aria-label", `${source.chip}: ${source.label}`);
      item.append(link);
      sources.append(item);
    }

    const details = article.querySelector("details");
    appendLinkedText(details.querySelector("p"), example.body);
    if (index === 0) {
      const reading = document.createElement("p");
      const label = document.createElement("strong");
      label.textContent = "Our reading: ";
      reading.append(label);
      appendLinkedText(reading, value.doIntro);
      details.append(reading);
    }

    els.doExamples.append(article);
    // Keep the findings together, then show their context across both columns.
    if (example.posts?.length) els.panels.append(renderPosts(example));
  });
}

function updateScrollButtons() {
  const { scrollLeft, scrollWidth, clientWidth } = els.bar;
  els.scrollLeft.hidden = scrollLeft <= 1;
  els.scrollRight.hidden = scrollWidth - clientWidth - scrollLeft <= 1;

  // Keep fragments of long names from peeking out behind the controls.
  const start = scrollLeft + els.scrollLeft.offsetWidth;
  const end = scrollLeft + clientWidth - els.scrollRight.offsetWidth;
  for (const tab of els.bar.children) {
    const x = tab.offsetLeft;
    tab.classList.toggle("clipped", x < start - 1 || x + tab.offsetWidth > end + 1);
  }
}

function centerTab(tab = els.bar.children[state.index], behavior = "instant") {
  els.bar.scrollTo({
    left: tab.offsetLeft + (tab.offsetWidth - els.bar.clientWidth) / 2,
    behavior,
  });
  updateScrollButtons();
}

function moveIndex(step) {
  // With room for only one or two labels, the chevrons are previous/next.
  if (narrowIndex.matches) {
    activateTab(state.index + step);
    return;
  }
  // On wider screens, reveal the next group without changing the reading.
  const tabs = Array.from(els.bar.children);
  if (step < 0) tabs.reverse();
  const lastVisible = tabs.findLastIndex((tab) => !tab.classList.contains("clipped"));
  const target = tabs[lastVisible + 1];
  if (target) centerTab(target, scrollBehavior());
}

function selectValue(index) {
  if (index === state.index) return;

  state.index = index;
  const value = state.data.values[index];
  const selected = els.bar.children[index];
  for (const button of els.bar.children) {
    button.setAttribute("aria-selected", String(button === selected));
    button.tabIndex = button === selected ? 0 : -1;
  }
  els.sayHeading.textContent = value.title;
  els.sayText.textContent = value.say;
  els.panels.setAttribute("aria-labelledby", selected.id);
  renderExamples(value);
  observePosts(els.panels);
}

function activateTab(index) {
  anchorObserver.disconnect();
  const values = state.data.values;
  const next = (index + values.length) % values.length;
  const id = values[next].id;
  const hash = `#values/${id}`;
  if (location.hash !== hash) history.pushState({ value: id }, "", hash);
  selectValue(next);
  els.bar.children[next].focus({ preventScroll: true });
  centerTab(els.bar.children[next], scrollBehavior());
  els.values.scrollIntoView({ behavior: scrollBehavior() });
}

// The X widgets above About can change height after an anchor jump. Keep the
// destination in view until the reader starts navigating on their own.
const anchorObserver = new ResizeObserver(() => {
  if (location.hash === "#about" || location.hash === "#sources") {
    document.getElementById(location.hash.slice(1)).scrollIntoView({ behavior: "instant" });
  }
});

// Preserve the selected value when traversing ordinary anchors like #sources.
function restoreLocation() {
  anchorObserver.disconnect();
  const values = state.data.values;
  const deepLink = location.hash.startsWith("#values/");
  const id = deepLink ? location.hash.slice("#values/".length) : history.state?.value;
  const index = id ? values.findIndex((value) => value.id === id) : state.index;
  const focusTab = els.bar.contains(document.activeElement);
  selectValue(Math.max(0, index));
  history.replaceState({ value: values[state.index].id }, "");
  if (focusTab) els.bar.children[state.index].focus({ preventScroll: true });
  centerTab();
  if (deepLink) els.values.scrollIntoView({ behavior: "instant" });
  if (location.hash === "#about" || location.hash === "#sources") {
    anchorObserver.observe(els.values);
  }
}

function onBarKey(event) {
  const keys = {
    ArrowRight: 1,
    ArrowDown: 1,
    ArrowLeft: -1,
    ArrowUp: -1,
  };
  if (Object.hasOwn(keys, event.key)) {
    event.preventDefault();
    activateTab(state.index + keys[event.key]);
  } else if (event.key === "Home") {
    event.preventDefault();
    activateTab(0);
  } else if (event.key === "End") {
    event.preventDefault();
    activateTab(state.data.values.length - 1);
  }
}

function setupNav() {
  els.navToggle.addEventListener("click", () => {
    const open = els.nav.classList.toggle("open");
    els.navToggle.setAttribute("aria-expanded", open ? "true" : "false");
  });
  function closeMenu() {
    els.nav.classList.remove("open");
    els.navToggle.setAttribute("aria-expanded", "false");
  }
  document.addEventListener("click", (event) => {
    if (!els.navToggle.contains(event.target)) closeMenu();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && els.nav.classList.contains("open")) {
      closeMenu();
      els.navToggle.focus();
    }
  });
}

async function init() {
  const response = await fetch("content.json");
  if (!response.ok) throw new Error("Could not load site content.");
  state.data = await response.json();
  renderOverview(state.data);
  renderBar(state.data.values);
  document.getElementById("main").removeAttribute("aria-busy");
  els.bar.addEventListener("keydown", onBarKey);
  els.bar.addEventListener("focusin", (event) => {
    if (event.target.classList.contains("clipped")) centerTab(event.target);
  });
  els.bar.addEventListener("scroll", updateScrollButtons, { passive: true });
  els.scrollLeft.addEventListener("click", () => moveIndex(-1));
  els.scrollRight.addEventListener("click", () => moveIndex(1));
  window.addEventListener("resize", () => centerTab());
  window.addEventListener("hashchange", restoreLocation);
  for (const event of ["wheel", "touchstart", "keydown", "pointerdown"]) {
    window.addEventListener(event, () => anchorObserver.disconnect(), { passive: true });
  }
  setupNav();
  restoreLocation();
  document.fonts.ready.then(() => {
    centerTab();
    if (location.hash.startsWith("#values/") || location.hash === "#values") {
      els.values.scrollIntoView({ behavior: "instant" });
    }
  });
}

init().catch(() => {
  const main = document.getElementById("main");
  main.removeAttribute("aria-busy");
  main.textContent = "Could not load site content. Please reload the page.";
});
