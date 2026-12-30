const state = {
  data: null,
  index: 0,
};

const els = {
  bar: document.getElementById("value-bar"),
  barShell: document.getElementById("value-bar-shell"),
  panels: document.getElementById("value-panels"),
  sayHeading: document.getElementById("say-heading"),
  sayText: document.getElementById("say-text"),
  doIntro: document.getElementById("do-intro"),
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
    button.setAttribute("aria-selected", index === 0 ? "true" : "false");
    button.tabIndex = index === 0 ? 0 : -1;
    button.textContent = value.short;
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

  value.examples.forEach((example) => {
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

    fact.append(keyFact, keyLabel, status);

    const copy = document.createElement("div");
    copy.className = "example-copy";

    const title = document.createElement("h3");
    title.textContent = example.title;

    const takeaway = document.createElement("p");
    takeaway.className = "takeaway";
    takeaway.textContent = example.takeaway;

    const chips = document.createElement("ul");
    chips.className = "source-chips";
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

    copy.append(title, takeaway, chips, details);
    article.append(fact, copy);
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

function applySelection(index, focusTab) {
  const values = state.data.values;
  state.index = (index + values.length) % values.length;
  const value = values[state.index];

  [...els.bar.querySelectorAll("button")].forEach((button, buttonIndex) => {
    const selected = buttonIndex === state.index;
    button.setAttribute("aria-selected", selected ? "true" : "false");
    button.tabIndex = selected ? 0 : -1;
    if (selected && focusTab) button.focus();
  });

  els.sayHeading.textContent = value.title;
  els.sayText.textContent = value.say;
  els.doIntro.replaceChildren();
  appendLinkedText(els.doIntro, value.doIntro);
  els.panels.setAttribute("aria-labelledby", `tab-${value.id}`);
  renderExamples(value);

  const selected = els.bar.querySelector('[aria-selected="true"]');
  if (selected) {
    selected.scrollIntoView({
      inline: "center",
      block: "nearest",
      behavior: scrollBehavior(),
    });
  }
  updateBarFade();
  if (focusTab) {
    els.panels.scrollIntoView({ block: "start", behavior: scrollBehavior() });
  }
}

function selectValue(index, focusTab) {
  if (!focusTab || reduceMotion.matches) {
    applySelection(index, focusTab);
    return;
  }

  els.panels.classList.add("is-fading");
  window.setTimeout(() => {
    applySelection(index, focusTab);
    els.panels.classList.remove("is-fading");
  }, 140);
}

function onBarKey(event) {
  const keys = {
    ArrowRight: 1,
    ArrowDown: 1,
    ArrowLeft: -1,
    ArrowUp: -1,
  };
  if (event.key in keys) {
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
  els.nav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      els.nav.classList.remove("open");
      els.navToggle.setAttribute("aria-expanded", "false");
    });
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
}

init().catch(() => setText("headline", "Could not load site content. Please reload the page."));
