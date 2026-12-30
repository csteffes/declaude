const toggle = document.querySelector(".nav-toggle");
const menu = document.querySelector("#site-nav");
function menuState(open) {
  menu.classList.toggle("open", open);
  toggle.setAttribute("aria-expanded", String(open));
}
document.addEventListener("click", event => {
  menuState(toggle.contains(event.target) && !menu.classList.contains("open"));
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && menu.classList.contains("open")) {
    menuState(false);
    toggle.focus();
  }
});
