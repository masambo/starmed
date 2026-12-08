/** Shared navigation and restrained motion for Star Medical's editorial pages. */
export {};

const header = document.getElementById("main-nav");
const toggle = document.getElementById(
  "hamburger-btn",
) as HTMLButtonElement | null;
const menu = document.getElementById("mobile-nav-drawer");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
function closeMenu(restoreFocus = false): void {
  if (!menu || !toggle) return;
  menu.hidden = true;
  toggle.setAttribute("aria-expanded", "false");
  toggle.setAttribute("aria-label", "Open navigation");
  if (restoreFocus) toggle.focus();
}
toggle?.addEventListener("click", () => {
  if (!menu) return;
  const open = toggle.getAttribute("aria-expanded") !== "true";
  menu.hidden = !open;
  toggle.setAttribute("aria-expanded", String(open));
  toggle.setAttribute(
    "aria-label",
    open ? "Close navigation" : "Open navigation",
  );
});
menu
  ?.querySelectorAll("a")
  .forEach((link) => link.addEventListener("click", () => closeMenu()));
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && menu && !menu.hidden) closeMenu(true);
});
document.addEventListener("click", (event) => {
  if (menu && !menu.hidden && !header?.contains(event.target as Node))
    closeMenu();
});
const desktop = window.matchMedia("(min-width: 851px)");
desktop.addEventListener("change", (event) => {
  if (event.matches) closeMenu();
});
function updateHeader(): void {
  header?.classList.toggle("scrolled", window.scrollY > 12);
}
window.addEventListener("scroll", updateHeader, { passive: true });
updateHeader();

if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-seen");
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.12 },
  );
  if (!reducedMotion.matches)
    document
      .querySelectorAll(".care-item")
      .forEach((item) => observer.observe(item));
}

// Native details remain usable without JavaScript. Only the selected photograph changes.
const photo = document.getElementById(
  "clinic-photo",
) as HTMLImageElement | null;
const caption = document.getElementById("clinic-caption");
const clinics = document.querySelectorAll<HTMLDetailsElement>("[data-clinic]");
let photoVersion = 0;
clinics.forEach((clinic) =>
  clinic.addEventListener("toggle", () => {
    if (!clinic.open || !photo) return;
    clinics.forEach((other) => {
      if (other !== clinic) other.open = false;
    });
    const id = clinic.dataset.clinic!;
    const name = clinic.querySelector("summary")!.textContent!.trim();
    const version = ++photoVersion;
    const next = new Image();
    next.onload = () => {
      if (version !== photoVersion) return;
      photo.src = next.src;
      photo.alt = `Star Medical ${name} practice`;
      if (caption)
        caption.textContent = `${name} · ${["ongwediva", "oshakati"].includes(id) ? "Northern Namibia" : "Windhoek"}`;
      if (!reducedMotion.matches)
        photo.animate([{ opacity: 0.55 }, { opacity: 1 }], {
          duration: 450,
          easing: "ease-out",
        });
    };
    next.src = `images/clinic-${id}.webp`;
  }),
);

const service = document.getElementById(
  "enquiry-service",
) as HTMLInputElement | null;
const selectedService = new URLSearchParams(location.search).get("service");
if (
  service &&
  ["Home based nursing", "Mental health"].includes(selectedService || "")
) {
  service.value = selectedService!;
}
