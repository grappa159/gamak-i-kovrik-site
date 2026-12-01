(() => {
  "use strict";

// Group filtering and the in-browser confirmation follow the reusable controls from Окта.
function initDayFilter() {
  const controls = Array.from(document.querySelectorAll("[data-day]"));
  const lists = document.querySelectorAll("[data-day-list]");

  function selectDay(day) {
    for (const control of controls) {
      control.setAttribute("aria-pressed", String(control.dataset.day === day));
    }
    for (const list of lists) list.hidden = list.dataset.dayList !== day;
  }

  for (const control of controls) {
    control.addEventListener("click", () => selectDay(control.dataset.day));
    control.disabled = false;
  }
}

function initBookingForm() {
  const form = document.querySelector("#booking-form");
  const name = document.querySelector("#booking-name");
  const phone = document.querySelector("#booking-phone");
  const direction = document.querySelector("#booking-direction");
  const date = document.querySelector("#booking-date");
  const title = document.querySelector("#booking-title");
  const receipt = document.querySelector("#booking-receipt");
  const receiptTitle = document.querySelector("#receipt-title");
  const details = document.querySelector("#receipt-details");
  const status = document.querySelector("#booking-status");
  const selection = document.querySelector("#schedule-selection");
  const studioDate = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Vladivostok" });
  const displayDate = new Intl.DateTimeFormat("ru-RU", {
    day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
  });
  let suggestedTime = "";

  function updateMinDate() {
    date.min = studioDate.format(new Date());
  }

  function nextDateOn(day, time) {
    const now = new Date();
    const dayInStudio = studioDate.format(now);
    const clockInStudio = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Vladivostok", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    }).format(now);
    const target = new Date(dayInStudio + "T12:00:00Z");
    let offset = (Number(day) + 1 - target.getUTCDay() + 7) % 7;
    if (offset === 0 && clockInStudio >= time) offset = 7;
    target.setUTCDate(target.getUTCDate() + offset);
    return target.toISOString().slice(0, 10);
  }

  function setSuggestedTime(value) {
    suggestedTime = value;
    selection.hidden = !value;
    selection.textContent = value ? "Время из расписания: " + value : "";
  }

  function showForm() {
    form.hidden = false;
    receipt.hidden = true;
    details.textContent = "";
    status.textContent = "";
  }

  updateMinDate();
  name.addEventListener("input", () => name.setCustomValidity(""));
  phone.addEventListener("input", () => phone.setCustomValidity(""));
  direction.addEventListener("change", () => setSuggestedTime(""));
  date.addEventListener("focus", updateMinDate);
  date.addEventListener("change", () => setSuggestedTime(""));

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    updateMinDate();
    const cleanName = name.value.trim();
    const digits = phone.value.replace(/\D/g, "");
    const validPhone = /^\+?[\d\s().-]+$/.test(phone.value.trim()) && digits.length >= 10 && digits.length <= 15;
    name.setCustomValidity(cleanName.length < 2 || !/\p{L}/u.test(cleanName) ? "Введите тестовое имя из двух или более символов." : "");
    phone.setCustomValidity(validPhone ? "" : "Введите тестовый телефон из 10–15 цифр.");
    if (!form.reportValidity()) return;

    const formattedDate = displayDate.format(new Date(date.value + "T12:00:00Z"));
    const timeLabel = suggestedTime ? " · " + suggestedTime : "";
    details.textContent = direction.selectedOptions[0].textContent + " · " + formattedDate + timeLabel;
    form.reset();
    setSuggestedTime("");
    form.hidden = true;
    receipt.hidden = false;
    receiptTitle.focus({ preventScroll: true });
    status.textContent = "Заявка не отправлена.";
  });

  document.querySelector("#booking-reset").addEventListener("click", () => {
    showForm();
    updateMinDate();
    name.focus({ preventScroll: true });
  });

  for (const link of document.querySelectorAll("[data-book-direction]")) {
    link.addEventListener("click", (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      showForm();
      updateMinDate();
      direction.value = link.dataset.bookDirection;
      setSuggestedTime(link.dataset.classTime ?? "");
      if (suggestedTime) date.value = nextDateOn(link.dataset.classDay, suggestedTime);
      title.focus({ preventScroll: true });
    });
  }

  form.querySelector("fieldset").disabled = false;
}

function initNavigation() {
  const menu = document.querySelector("#site-nav");
  const toggle = document.querySelector(".menu-toggle");
  const header = document.querySelector(".site-header");
  const narrow = matchMedia("(max-width: 860px)");

  function setMenu(open) {
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Закрыть меню" : "Открыть меню");
    menu.classList.toggle("is-open", open);
  }

  toggle.addEventListener("click", () => setMenu(toggle.getAttribute("aria-expanded") !== "true"));
  for (const link of menu.querySelectorAll("a[href^='#']")) {
    link.addEventListener("click", (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      if (narrow.matches) {
        const heading = document.querySelector(link.hash + " h2");
        heading.setAttribute("tabindex", "-1");
        heading.focus({ preventScroll: true });
      }
      setMenu(false);
    });
  }
  header.querySelector(".header-book").addEventListener("click", () => setMenu(false));
  document.addEventListener("pointerdown", (event) => {
    if (!header.contains(event.target)) setMenu(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
      setMenu(false);
      toggle.focus();
    }
  });
  narrow.addEventListener("change", () => setMenu(false));
}

function initReveals() {
  if (!("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add("is-visible");
      observer.unobserve(entry.target);
    }
  });

  for (const section of document.querySelectorAll("[data-reveal]")) {
    if (section.getBoundingClientRect().top <= window.innerHeight) continue;
    section.classList.add("will-reveal");
    observer.observe(section);
  }
}

initNavigation();
initDayFilter();
initBookingForm();
initReveals();
document.documentElement.classList.add("has-js");

})();
