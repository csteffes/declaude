const state = {
  data: null,
  index: 0,
};

const els = {
  bar: document.getElementById("value-bar"),
  sayHeading: document.getElementById("say-heading"),
  sayText: document.getElementById("say-text"),
  doIntro: document.getElementById("do-intro"),
  doExamples: document.getElementById("do-examples"),
  doGap: document.getElementById("do-gap"),
  navToggle: document.querySelector(".nav-toggle"),
  nav: document.getElementById("site-nav"),
};

function setText(id, value) {
  const node = document.getElementById(id);
  if (node) node.textContent = value;
}

function renderMission(data) {
  setText("mission-eyebrow", data.mission.eyebrow);
  setText("mission-headline", data.mission.headline);
  setText("mission-body", data.mission.body);
  setText("mission-labeled", data.mission.labeledMission);
  setText("mission-note", data.mission.note);
  setText("values-intro", data.valuesIntro);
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
    button.setAttribute("aria-controls", "say-panel");
    button.setAttribute("aria-selected", index === 0 ? "true" : "false");
    button.tabIndex = index === 0 ? 0 : -1;
    button.textContent = value.short;
    button.addEventListener("click", () => selectValue(index, true));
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

    const status = document.createElement("p");
    status.className = "status";
    status.textContent = example.status;

    const title = document.createElement("h4");
    title.textContent = example.title;

    const body = document.createElement("p");
    appendLinkedText(body, example.body);

    const list = document.createElement("ul");
    list.className = "source-list";
    example.sources.forEach((source) => {
      const item = document.createElement("li");
      const link = document.createElement("a");
      link.href = source.url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = source.label;
      item.appendChild(link);
      list.appendChild(item);
    });

    article.append(status, title, body, list);
    els.doExamples.appendChild(article);
  });
}

function selectValue(index, focusTab) {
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
  document.getElementById("say-panel").setAttribute("aria-labelledby", `tab-${value.id}`);
  renderExamples(value);

  const selected = els.bar.querySelector('[aria-selected="true"]');
  if (selected) {
    selected.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
  }
  if (focusTab) {
    document.getElementById("say-panel").scrollIntoView({ block: "start", behavior: "smooth" });
  }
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
  if (!response.ok) {
    setText("mission-headline", "Could not load site content.");
    return;
  }
  state.data = await response.json();
  renderMission(state.data);
  renderBar(state.data.values);
  els.bar.addEventListener("keydown", onBarKey);
  setupNav();
  selectValue(0, false);
}

init();
