const state = {
  data: null,
  index: -1,
};

const els = {
  bar: document.getElementById("value-bar"),
  barShell: document.getElementById("value-bar-shell"),
  panels: document.getElementById("value-panels"),
  sayHeading: document.getElementById("say-heading"),
  sayText: document.getElementById("say-text"),
  doExamples: document.getElementById("do-examples"),
  doGap: document.getElementById("do-gap"),
  navToggle: document.querySelector(".nav-toggle"),
  nav: document.getElementById("site-nav"),
};

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

function setText(id, value) {
  const node = document.getElementById(id);
  if (node) node.textContent = value;
}

function scrollBehavior() {
  return reduceMotion.matches ? "auto" : "smooth";
}

function renderOverview(data) {
  setText("intro-label", data.introduction.label);
  setText("headline", data.introduction.headline);
  setText("intro-body", data.introduction.body);
  setText("explore", data.introduction.action);
  setText("checked", data.site.checked);
  setText("mission-label", data.mission.eyebrow);
  setText("mission-text", data.mission.headline);
  setText("mission-note", data.mission.note);
  document.getElementById("values-source").href = data.valuesSourceUrl;
  const source = document.getElementById("mission-source");
  source.href = data.mission.sourceUrl;
  source.textContent = data.mission.sourceLabel;
}

function renderBar(values) {
  els.bar.innerHTML = "";
  values.forEach((value, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.role = "tab";
    button.id = `tab-${value.id}`;
    button.setAttribute("aria-controls", "value-panels");
    const number = document.createElement("span");
    number.setAttribute("aria-hidden", "true");
    number.textContent = String(index + 1).padStart(2, "0");
    button.append(number, value.short);
    button.addEventListener("click", () => selectValue(index, true));
    els.bar.appendChild(button);
  });
  updateBarFade();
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

function isQuoteFact(fact) {
  return /[“”"]/.test(fact) || fact.length > 16;
}

function renderExamples(value) {
  els.doExamples.innerHTML = "";
  els.doGap.hidden = true;
  els.doGap.textContent = "";

  if (!value.examples.length) {
    els.doGap.hidden = false;
    els.doGap.textContent = value.gap || "No well-supported counterexample is listed for this value.";
    return;
  }

  value.examples.forEach((example, index) => {
    const article = document.createElement("article");
    article.className = "example";

    const fact = document.createElement("div");
    fact.className = "example-fact";

    const keyFact = document.createElement("p");
    keyFact.className = isQuoteFact(example.keyFact) ? "key-fact is-quote" : "key-fact";
    keyFact.textContent = example.keyFact;

    const keyLabel = document.createElement("p");
    keyLabel.className = "key-fact-label";
    keyLabel.textContent = example.keyFactLabel;

    const status = document.createElement("p");
    status.className = `status status-${example.statusType}`;
    status.textContent = example.status;

    fact.append(keyFact, keyLabel);

    const title = document.createElement("h3");
    title.textContent = example.title;

    const takeaway = document.createElement("p");
    takeaway.className = "takeaway";
    takeaway.textContent = example.takeaway;

    const chips = document.createElement("ul");
    chips.className = "source-links";
    example.sources.forEach((source) => {
      const item = document.createElement("li");
      const link = document.createElement("a");
      link.href = source.url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = source.chip;
      link.setAttribute("aria-label", source.label);
      item.appendChild(link);
      chips.appendChild(item);
    });

    const details = document.createElement("details");
    details.className = "evidence";
    const summary = document.createElement("summary");
    summary.textContent = "Read the evidence";
    const body = document.createElement("p");
    appendLinkedText(body, example.body);
    details.append(summary, body);

    if (index === 0) {
      const reading = document.createElement("p");
      const label = document.createElement("strong");
      label.textContent = "Our reading: ";
      reading.append(label);
      appendLinkedText(reading, value.doIntro);
      details.append(reading);
    }

    article.append(title, fact, takeaway, status, chips, details);
    els.doExamples.appendChild(article);
  });
}

function updateBarFade() {
  const maxScroll = els.bar.scrollWidth - els.bar.clientWidth;
  const overflow = maxScroll > 4;
  els.barShell.classList.toggle("can-scroll-left", overflow && els.bar.scrollLeft > 4);
  els.barShell.classList.toggle(
    "can-scroll-right",
    overflow && els.bar.scrollLeft < maxScroll - 4
  );
}

function selectValue(index, focusTab) {
  const values = state.data.values;
  const next = (index + values.length) % values.length;
  const selected = els.bar.children[next];
  if (next !== state.index) {
    state.index = next;
    const value = values[next];
    for (const button of els.bar.children) {
      button.setAttribute("aria-selected", String(button === selected));
      button.tabIndex = button === selected ? 0 : -1;
    }
    els.sayHeading.textContent = value.title;
    els.sayText.textContent = value.say;
    els.panels.setAttribute("aria-labelledby", selected.id);
    renderExamples(value);
  }
  if (focusTab) {
    selected.focus({ preventScroll: true });
    els.bar.scrollTo({
      left: selected.offsetLeft + (selected.offsetWidth - els.bar.clientWidth) / 2,
      behavior: scrollBehavior(),
    });
    document.getElementById("values").scrollIntoView({ behavior: scrollBehavior() });
  }
  updateBarFade();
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
    selectValue(state.index + keys[event.key], true);
  } else if (event.key === "Home") {
    event.preventDefault();
    selectValue(0, true);
  } else if (event.key === "End") {
    event.preventDefault();
    selectValue(state.data.values.length - 1, true);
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
  els.bar.addEventListener("keydown", onBarKey);
  els.bar.addEventListener("scroll", updateBarFade, { passive: true });
  window.addEventListener("resize", updateBarFade);
  setupNav();
  selectValue(0, false);
  document.fonts.ready.then(updateBarFade);
}

init().catch(() => setText("headline", "Could not load site content. Please reload the page."));
