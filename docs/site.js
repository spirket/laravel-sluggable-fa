"use strict";

const root = document.documentElement;
const persian = root.lang === "fa";
const DAY = 86400000;

// The language of the code

function show(language) {
  root.dataset.code = language;
  for (const button of document.querySelectorAll("button[data-code]")) {
    button.setAttribute("aria-pressed", button.dataset.code === language);
  }
}

show(root.dataset.code);

// A link that ends in ?code=php opens the page in that language, and so does the page about it.
if ("about" in root.dataset) remember(root.dataset.code);
if (new URLSearchParams(location.search).has("code")) {
  remember(root.dataset.code);
  history.replaceState(null, "", location.pathname + location.hash);
}

function remember(language) {
  try {
    localStorage.setItem("code", language);
  } catch {}
}

document.addEventListener("click", ({ target }) => {
  if (target.matches("button[data-code]") && "about" in root.dataset) {
    if (target.dataset.code !== root.dataset.code) location.href = `../${target.dataset.code}/`;
  } else if (target.matches("button[data-code]")) {
    // What is being read stays where it is while the code above it changes.
    const read = [...document.querySelectorAll(".text > *, main > section, footer")].find(
      (part) => part.getBoundingClientRect().bottom > 80,
    );
    const top = read.getBoundingClientRect().top;
    show(target.dataset.code);
    if (scrollY) scrollBy({ top: read.getBoundingClientRect().top - top, behavior: "instant" });
    remember(target.dataset.code);
  }
  const output = target.closest(".output");
  const copy = target.closest(".copy");
  if (output) copied(output, [...output.querySelectorAll("b")].find((value) => value.offsetParent).innerText);
  else if (copy) copied(copy, copy.parentElement.querySelector(`.${root.dataset.code}, .prompt > pre`).innerText);
});

async function copied(button, text) {
  await navigator.clipboard.writeText(text);
  const status = document.querySelector("[role=status]");
  button.classList.add("copied");
  status.textContent = status.dataset.copied;
  setTimeout(() => {
    button.classList.remove("copied");
    status.textContent = "";
  }, 1500);
}

document.querySelector(".markdown")?.addEventListener("click", async ({ currentTarget }) => {
  copied(currentTarget, await (await fetch("index.md")).text());
});

// Light and dark

document.querySelector(".theme").addEventListener("click", () => {
  // With no choice saved, the page is light, as the pages of spirket.github.io are.
  const dark = root.dataset.theme !== "light";
  root.dataset.theme = dark ? "light" : "dark";
  try {
    localStorage.setItem("theme", root.dataset.theme);
  } catch {}
});

// The menu of a narrow screen

const menu = document.querySelector(".menu");
function toggle(open) {
  document.body.classList.toggle("opened", open);
  menu.setAttribute("aria-expanded", open);
}
menu?.addEventListener("click", () => toggle(!document.body.classList.contains("opened")));

// The search

const finder = document.querySelector(".finder");
const query = finder.querySelector("input");
const found = finder.querySelector("ol");
let entries = null;

// A search finds Persian text however its letters and digits were typed.
const plain = (text) =>
  text
    .toLowerCase()
    .replace(/[۰-۹]/g, (digit) => "۰۱۲۳۴۵۶۷۸۹".indexOf(digit))
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/\u200c/g, " ");

async function find() {
  finder.showModal();
  query.select();
  entries ??= await (await fetch(`${document.body.dataset.home}search.json`)).json();
  search();
}

function search() {
  const words = plain(query.value).split(/\s+/).filter(Boolean);
  const results = entries
    .map((entry, order) => {
      const title = plain(`${entry.page} ${entry.title}`);
      const text = plain(entry.text);
      const score = words.reduce((sum, word) => (title.includes(word) ? sum + 10 : text.includes(word) ? sum + 1 : -Infinity), 0);
      return { entry, order, text, score };
    })
    .filter(({ score, entry }) => (words.length ? score > 0 : entry.title === "" || entry.url.endsWith("/")))
    .sort((one, other) => other.score - one.score || one.order - other.order)
    .slice(0, 12);

  found.replaceChildren(
    ...results.map(({ entry, text }, index) => {
      const link = document.createElement("a");
      link.href = document.body.dataset.home + entry.url;
      link.setAttribute("aria-selected", index === 0);
      const title = document.createElement("strong");
      title.textContent = entry.title ? `${entry.page}: ${entry.title}` : entry.page;
      const line = document.createElement("span");
      const at = words.length ? text.indexOf(words[0]) : -1;
      const from = Math.max(0, at - 30);
      if (at < 0) line.textContent = entry.text.slice(0, 120);
      else {
        const match = document.createElement("mark");
        match.textContent = entry.text.slice(at, at + words[0].length);
        line.append((from ? "… " : "") + entry.text.slice(from, at), match, entry.text.slice(at + words[0].length, at + 120));
      }
      link.append(title, line);
      const item = document.createElement("li");
      item.append(link);
      return item;
    }),
  );
  if (!results.length) {
    const none = document.createElement("li");
    none.className = "none";
    none.textContent = finder.dataset.nothing;
    found.append(none);
  }
}

for (const button of document.querySelectorAll("button.search")) button.addEventListener("click", find);
query.addEventListener("input", () => entries && search());
finder.addEventListener("click", ({ target }) => {
  if (target === finder || target.closest("li a")) finder.close();
});
finder.addEventListener("keydown", (event) => {
  const links = [...found.querySelectorAll("a")];
  const at = links.findIndex((link) => link.getAttribute("aria-selected") === "true");
  // Escape would only empty the field at first.
  if (event.key === "Escape") finder.close();
  if (event.key === "Enter" && event.target === query) {
    event.preventDefault();
    links[at]?.click();
  }
  const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
  if (!step || !links.length) return;
  event.preventDefault();
  const next = links[(at + step + links.length) % links.length];
  links[at].setAttribute("aria-selected", "false");
  next.setAttribute("aria-selected", "true");
  next.scrollIntoView({ block: "nearest" });
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && document.body.classList.contains("opened")) toggle(false);
  if (event.code === "KeyK" && (event.metaKey || event.ctrlKey)) {
    event.preventDefault();
    if (!finder.open) find();
  } else if (event.key === "/" && !event.target.matches("input, select") && !finder.open) {
    event.preventDefault();
    find();
  }
});

// The calendar, which counts as the packages do

const yearDays = (year) => 365 * (year - 1) + Math.floor((8 * year + 21) / 33);
const isLeap = (year) => yearDays(year + 1) - yearDays(year) === 366;
const monthDays = (year, month) => (month <= 6 ? 31 : month <= 11 || isLeap(year) ? 30 : 29);
const unixDays = ({ year, month, day }) => yearDays(year) + day - 1 - 492268 + (month <= 7 ? 31 * (month - 1) : 30 * (month - 1) + 6);

function fromUnixDays(days) {
  days += 492268;
  let year = 1 + Math.floor((33 * days + 3) / 12053);
  while (yearDays(year) > days) year--;
  while (yearDays(year + 1) <= days) year++;
  days -= yearDays(year);

  return days < 186
    ? { year, month: Math.floor(days / 31) + 1, day: (days % 31) + 1 }
    : { year, month: Math.floor((days - 186) / 30) + 7, day: ((days - 186) % 30) + 1 };
}

const months = persian
  ? ["فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور", "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"]
  : ["Farvardin", "Ordibehesht", "Khordad", "Tir", "Mordad", "Shahrivar", "Mehr", "Aban", "Azar", "Dey", "Bahman", "Esfand"];
const weekdays = persian
  ? ["شنبه", "یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه"]
  : ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const weekday = (days) => (((days + 5) % 7) + 7) % 7;
const digits = (number) => (persian ? String(number).replace(/\d/g, (digit) => "۰۱۲۳۴۵۶۷۸۹"[digit]) : String(number));
const words = (date) => `${weekdays[weekday(unixDays(date))]} ${digits(date.day)} ${months[date.month - 1]} ${digits(date.year)}`;

// The calendar: one month at a time, and what the package makes of the picked day

const board = document.querySelector(".board");
if (board) calendar();

function calendar() {
  const FIRST = unixDays({ year: 1, month: 1, day: 1 });
  const LAST = unixDays({ year: 1700, month: 1, day: 1 }) - 1;
  const $ = (selector) => board.querySelector(selector);
  const today = Math.floor((Date.now() + 3.5 * 3600000) / DAY);
  const days = $(".days");
  const yearInput = $(".month input");
  const monthSelect = $(".month select");
  const field = $(".find input");
  const problem = $("#find-error");
  const facts = $(".picked dl");
  const gregorianText = (number, options) => new Date(number * DAY).toLocaleDateString("en-GB", { ...options, timeZone: "UTC" });
  let picked = today;
  let view = fromUnixDays(today);

  monthSelect.append(...months.map((name, index) => new Option(name, index + 1)));
  monthSelect.addEventListener("change", () => look(view.year, Number(monthSelect.value)));

  function cell(role, text = "") {
    const span = document.createElement("span");
    span.setAttribute("role", role);
    span.textContent = text;
    return span;
  }

  function row(cells) {
    const line = document.createElement("div");
    line.setAttribute("role", "row");
    line.append(...cells);
    return line;
  }

  // As in the packages, a holiday is on a fixed day of the year, or on one date.
  const holidays = JSON.parse(board.dataset.holidays);
  function holiday(number) {
    const { year, month, day } = fromUnixDays(number);
    const fixed = `${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    return [holidays[fixed], holidays[`${year}-${fixed}`]].filter(Boolean).join(persian ? "، " : ", ");
  }

  function look(year, month) {
    if (year < 1 || year > 1699) return;
    view = { year, month };
    const first = unixDays({ year, month, day: 1 });
    const length = monthDays(year, month);
    const cells = Array.from({ length: weekday(first) }, () => cell("gridcell"));
    // The day that the Tab key reaches: the picked one, or the first of another month.
    const reached = picked >= first && picked < first + length ? picked : first;

    for (let number = first; number < first + length; number++) {
      const date = fromUnixDays(number);
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.days = number;
      button.setAttribute("role", "gridcell");
      const off = holiday(number);
      const label = [words(date), gregorianText(number, { day: "numeric", month: "long", year: "numeric" }), off];
      button.setAttribute("aria-label", label.filter(Boolean).join(", "));
      button.title = off;
      button.classList.toggle("holiday", off !== "");
      button.setAttribute("aria-selected", number === picked);
      if (number === today) button.setAttribute("aria-current", "date");
      button.tabIndex = number === reached ? 0 : -1;
      button.classList.toggle("friday", weekday(number) === 6);
      const small = document.createElement("small");
      small.textContent = new Date(number * DAY).getUTCDate();
      button.append(digits(date.day), small);
      cells.push(button);
    }
    if (month === 12 && length === 29) {
      const missing = cell("gridcell", digits(30));
      missing.className = "missing";
      missing.title = board.dataset.missing;
      cells.push(missing);
    }
    while (cells.length % 7) cells.push(cell("gridcell"));

    const heading = row(weekdays.map((name) => cell("columnheader", persian ? name[0] : name.slice(0, 3))));
    days.replaceChildren(heading, ...Array.from({ length: cells.length / 7 }, (_, week) => row(cells.slice(week * 7, week * 7 + 7))));
    yearInput.value = year;
    monthSelect.value = month;
  }

  function pick(number, focus = false) {
    picked = Math.min(Math.max(number, FIRST), LAST);
    const date = fromUnixDays(picked);
    const { year, month, day } = date;
    look(year, month);
    if (focus) days.querySelector("[aria-selected=true]").focus();

    const pad = (value, length = 2) => String(value).padStart(length, "0");
    const ordinal = picked - unixDays({ year, month: 1, day: 1 }) + 1;
    const distance = picked - today;
    const names = ["شنبه", "یکشنبه", "دوشنبه", "سه شنبه", "چهارشنبه", "پنج شنبه", "جمعه"];
    const persianMonths = ["فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور", "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"];

    $(".picked strong").textContent = words(date);
    $(".gregorian").textContent = gregorianText(picked, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    facts.replaceChildren(
      ...(persian
        ? [
            ["روز سال", `${digits(ordinal)} از ${digits(isLeap(year) ? 366 : 365)}`],
            ["تا امروز", distance ? `${digits(Math.abs(distance))} روز ${distance > 0 ? "بعد" : "قبل"}` : "امروز"],
          ]
        : [
            ["Day of year", `${ordinal} of ${isLeap(year) ? 366 : 365}`],
            [
              "From today",
              distance ? `${Math.abs(distance)} ${Math.abs(distance) === 1 ? "day" : "days"} ${distance > 0 ? "later" : "ago"}` : "Today",
            ],
          ]
      )
        .concat(holiday(picked) ? [[board.dataset.holiday, holiday(picked)]] : [])
        .map(([name, value]) => {
          const pair = document.createElement("div");
          const term = document.createElement("dt");
          const detail = document.createElement("dd");
          term.textContent = name;
          detail.textContent = value;
          pair.append(term, detail);
          if (name === board.dataset.holiday) pair.className = "whole";
          return pair;
        }),
    );
    $("[data-output=code] .go").textContent = `jalali.D(${year}, ${month}, ${day})`;
    $("[data-output=code] .rust").textContent = `jalali!(${year}/${month}/${day})`;
    $("[data-output=code] .php").textContent = `JalaliDate::of(${year}, ${month}, ${day})`;
    $("[data-output=long] b").textContent = `${names[weekday(picked)]} ${day} ${persianMonths[month - 1]} ${year}`;
    $("[data-output=stored] b").textContent = new Date(picked * DAY).toISOString().slice(0, 10);
  }

  // read takes a date of either calendar, in any digits. A year from 1700 is Gregorian, as in the packages.
  function read(text) {
    const latin = text.replace(/[۰-۹]/g, (digit) => "۰۱۲۳۴۵۶۷۸۹".indexOf(digit)).replace(/[٠-٩]/g, (digit) => "٠١٢٣٤٥٦٧٨٩".indexOf(digit));
    const match = latin.trim().match(/^(\d{1,4})\s*[-/.]\s*(\d{1,2})\s*[-/.]\s*(\d{1,2})$/);
    if (!match) return { error: board.dataset.unread };
    const [year, month, day] = match.slice(1).map(Number);
    if (year >= 1700) {
      const date = new Date(Date.UTC(year, month - 1, day));
      const number = date.getTime() / DAY;
      return date.getUTCMonth() === month - 1 && number <= LAST ? { number } : { error: board.dataset.missing };
    }
    const real = year >= 1 && month >= 1 && month <= 12 && day >= 1 && day <= monthDays(year, month);
    return real ? { number: unixDays({ year, month, day }) } : { error: board.dataset.missing };
  }

  $(".find").addEventListener("submit", (event) => {
    event.preventDefault();
    const { number, error = "" } = read(field.value);
    problem.textContent = error;
    field.setAttribute("aria-invalid", error !== "");
    if (error) field.focus();
    else pick(number);
  });
  field.addEventListener("input", () => {
    problem.textContent = "";
    field.removeAttribute("aria-invalid");
  });

  const step = (count) => {
    const month = view.year * 12 + view.month - 1 + count;
    look(Math.floor(month / 12), (month % 12) + 1);
  };
  board.addEventListener("click", ({ target }) => {
    const button = target.closest("button");
    if (button?.dataset.days) pick(Number(button.dataset.days), true);
    else if (button?.dataset.month) step(Number(button.dataset.month));
    else if (button?.matches(".today")) pick(today);
  });
  yearInput.addEventListener("change", () => {
    const year = Number(yearInput.value.replace(/[۰-۹]/g, (digit) => "۰۱۲۳۴۵۶۷۸۹".indexOf(digit)));
    if (Number.isInteger(year) && year >= 1 && year <= 1699) look(year, view.month);
    else yearInput.value = view.year;
  });
  days.addEventListener("keydown", (event) => {
    const at = Number(event.target.dataset.days);
    const side = persian ? -1 : 1;
    const date = fromUnixDays(at);
    const sameDay = (count) => {
      const month = date.year * 12 + date.month - 1 + count;
      const to = { year: Math.floor(month / 12), month: (month % 12) + 1 };
      return unixDays({ ...to, day: Math.min(date.day, monthDays(to.year, to.month)) });
    };
    const to = {
      ArrowRight: () => at + side,
      ArrowLeft: () => at - side,
      ArrowDown: () => at + 7,
      ArrowUp: () => at - 7,
      Home: () => at - weekday(at),
      End: () => at + 6 - weekday(at),
      PageDown: () => sameDay(1),
      PageUp: () => sameDay(-1),
    }[event.key];
    if (!to || !at) return;
    event.preventDefault();
    pick(to(), true);
  });
  pick(today);
}

// The part of the page that is being read

const links = new Map([...document.querySelectorAll(".toc a")].map((link) => [link.hash.slice(1), link]));
const headings = [...document.querySelectorAll(".text h2[id]")];
function mark() {
  const end = scrollY + innerHeight >= root.scrollHeight - 4;
  const current = end
    ? headings.at(-1)
    : (headings.findLast((heading) => heading.getBoundingClientRect().top < innerHeight / 3) ?? headings[0]);
  for (const [id, link] of links) {
    if (id === current.id) link.setAttribute("aria-current", "true");
    else link.removeAttribute("aria-current");
  }
}
if (links.size) {
  addEventListener("scroll", mark, { passive: true });
  mark();
}

// The box on the first page: a title that the visitor types, and its slugs
const demo = document.querySelector(".demo");
if (demo && window.spirketSlug) {
  const input = demo.querySelector("input");
  const guess = demo.querySelector(".guess");
  const none = demo.querySelector(".none");
  const made = (kind) => demo.querySelector(`[data-slug="${kind}"]`);
  const write = (title = input.value, typed = false) => {
    const persian = spirketSlug.persian(title);
    const { slug, guessed } = spirketSlug.finglish(title);
    made("persian").querySelector("b").textContent = persian;
    made("finglish").querySelector("b").textContent = slug;
    // An empty field keeps its two lines, so that the box doesn't change its height.
    for (const kind of ["persian", "finglish"]) made(kind).parentElement.hidden = !persian && Boolean(title.trim());
    none.hidden = Boolean(persian) || !title.trim();
    // Only the words of the list are sure to be right, and the page says which ones aren't.
    guess.hidden = typed || !guessed.length;
    guess.replaceChildren(guess.dataset.label, " ");
    guessed.slice(0, 4).forEach(([word, latin], at) => {
      const pair = document.createElement("b");
      pair.append(Object.assign(document.createElement("bdi"), { textContent: word, lang: "fa" }), " → ", latin);
      guess.append(at ? (document.dir === "rtl" ? "، " : ", ") : "", pair);
    });
    guess.append(". ", Object.assign(document.createElement("a"), { href: demo.dataset.words, textContent: demo.dataset.own }));
    for (const chip of demo.querySelectorAll("[data-title]")) chip.setAttribute("aria-pressed", chip.dataset.title === input.value);
  };
  input.addEventListener("input", () => write());
  demo.addEventListener("submit", (event) => event.preventDefault());
  demo.addEventListener("click", ({ target }) => {
    const chip = target.closest("[data-title]");
    if (!chip) return;
    input.value = chip.dataset.title;
    write();
  });
  write();

  // Until the visitor touches the box, sample titles type themselves into the field, one letter
  // at a time. The first touch stops that for good and leaves the field empty.
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const titles = [...demo.querySelectorAll("[data-title]")].map((chip) => chip.dataset.title);
    const live = demo.querySelector("[aria-live]");
    const layer = Object.assign(document.createElement("span"), { className: "typed", dir: "rtl", lang: "fa", ariaHidden: "true" });
    const text = document.createElement("span");
    layer.append(text, document.createElement("i"));
    let at = 0;
    let shown = [...titles[0]];
    let grow = false;
    let timer;
    const step = () => {
      const whole = [...titles[at]];
      let wait = 35;
      if (grow) {
        shown = whole.slice(0, shown.length + 1);
        grow = shown.length < whole.length;
        wait = grow ? 60 + Math.random() * 80 : 1800;
      } else {
        shown.pop();
        if (!shown.length) {
          at = (at + 1) % titles.length;
          grow = true;
          wait = 450;
        }
      }
      text.textContent = shown.join("");
      write(text.textContent, true);
      timer = setTimeout(step, wait);
    };
    const stop = () => {
      if (!layer.isConnected) return;
      clearTimeout(timer);
      layer.remove();
      demo.classList.remove("typing");
      live.setAttribute("aria-live", "polite");
      write();
    };
    text.textContent = titles[0];
    input.value = "";
    input.after(layer);
    demo.classList.add("typing");
    live.setAttribute("aria-live", "off");
    write(titles[0], true);
    for (const touch of ["pointerdown", "focusin", "keydown"]) demo.addEventListener(touch, stop);
    timer = setTimeout(step, 1800);
  }
}

// Each cell of a table knows the name of its column, which a phone shows where the head of the table doesn't fit.
document.querySelectorAll(".table table").forEach((table) => {
  const labels = [...table.querySelectorAll("thead th")].map((head) => head.textContent.trim());
  table.querySelectorAll("tbody tr").forEach((row) => [...row.children].forEach((cell, at) => cell.dataset.label ?? (cell.dataset.label = labels[at] ?? "")));
});

// The first page has no menu of chapters, so a narrow screen gets one made from the page's own links.

if (document.body.classList.contains("home") && document.querySelector(".index")) {
  const persian = document.documentElement.lang === "fa";
  const button = document.createElement("button");
  button.type = "button";
  button.className = "menu";
  button.setAttribute("aria-expanded", "false");
  button.setAttribute("aria-controls", "menu");
  button.setAttribute("aria-label", persian ? "فهرست" : "Menu");
  button.innerHTML = '<svg class="icon" viewBox="0 0 20 20" aria-hidden="true"><path d="M3 6h14M3 10h14M3 14h14"/></svg>';
  document.querySelector(".tools").append(button);

  const panel = document.createElement("aside");
  panel.id = "menu";
  const ways = document.createElement("p");
  ways.className = "ways";
  for (const link of document.querySelectorAll(".bar nav a")) {
    if (link.closest("spirket-packages") || /github\.com/.test(link.href)) {
      const copy = document.createElement("a");
      copy.href = link.href;
      copy.textContent = link.textContent;
      if (link.closest("spirket-packages")) copy.className = "all";
      ways.prepend(copy);
    }
  }
  const chapters = document.createElement("nav");
  chapters.setAttribute("aria-label", document.querySelector(".index h2")?.textContent ?? "");
  for (const title of document.querySelectorAll(".index h3")) {
    const strong = document.createElement("strong");
    strong.textContent = title.textContent;
    const list = title.nextElementSibling?.cloneNode(true);
    if (list) chapters.append(strong, list);
  }
  panel.append(ways, chapters);
  document.querySelector(".bar").after(panel);

  const show = (open) => {
    document.body.classList.toggle("opened", open);
    button.setAttribute("aria-expanded", open);
  };
  button.addEventListener("click", () => show(!document.body.classList.contains("opened")));
  addEventListener("keydown", (event) => event.key === "Escape" && show(false));
  matchMedia("(min-width: 60.0625rem)").addEventListener("change", () => show(false));
}

// A long list or table shows its first rows on a narrow screen, with a button for the rest.

if (matchMedia("(max-width: 40rem)").matches) {
  const persian = document.documentElement.lang === "fa";
  const fold = (rows, keep, after) => {
    if (rows.length <= keep + 3) return;
    const rest = rows.slice(keep);
    const button = document.createElement("button");
    button.type = "button";
    button.className = "unfold";
    button.textContent = persian ? `نمایش هر ${rows.length.toLocaleString("fa-IR")} مورد` : `Show all ${rows.length}`;
    button.addEventListener("click", () => {
      for (const row of rest) row.hidden = false;
      button.remove();
    });
    for (const row of rest) row.hidden = true;
    after.after(button);
  };
  for (const list of document.querySelectorAll(".works ul")) fold([...list.children], 8, list);
  for (const table of document.querySelectorAll(".table")) {
    // A row that the address points at stays in view.
    if (location.hash && table.querySelector(`[id="${CSS.escape(location.hash.slice(1))}"]`)) continue;
    fold([...table.querySelectorAll("tbody tr")], 6, table);
  }
}
