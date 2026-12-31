// Writes the pages of docs/ from en.md and fa.md. Each "##" heading is a page, and its quote is the summary.
// Code blocks for Go, Rust, and PHP that follow each other become one block, and the reader chooses the language.
const fs = require("fs");
const path = require("path");
const hljs = require("highlight.js");
const { marked } = require("marked");

const docs = path.join(__dirname, "../../docs");
const name = "laravel-sluggable-fa";
const site = `https://spirket.github.io/${name}/`;
const person = "https://github.com/m-negahi";
const repository = `https://github.com/spirket/${name}`;

// A browser keeps style.css and site.js for a while. Their address changes with them, so a new page never gets an old one.
const version = require("crypto")
  .createHash("sha1")
  .update(["style.css", "site.js"].map((file) => fs.readFileSync(path.join(docs, file))).join("") + fs.readFileSync(path.join(__dirname, "slug.js")) + fs.readFileSync(path.join(__dirname, "../../words.json")))
  .digest("hex")
  .slice(0, 8);

// The box on the first page makes slugs in the browser. It must agree with the package on every title of the tests.
const slugSource = fs.readFileSync(path.join(__dirname, "slug.js"), "utf8").replace("__WORDS__", fs.readFileSync(path.join(__dirname, "../../words.json"), "utf8").trim());
new Function(slugSource)();
const slugs = globalThis.spirketSlug;
for (const { text, persian, finglish } of JSON.parse(fs.readFileSync(path.join(__dirname, "../../testdata/slugs.json"), "utf8"))) {
  if (slugs.persian(text) !== persian || slugs.finglish(text).slug !== finglish) throw new Error(`slug.js and the package differ on "${text}"`);
}
fs.writeFileSync(path.join(docs, "slug.js"), slugSource);

// The titles that the box offers. The first is in it when the page opens.
const examples = ["قیمت طلا در ۱۴۰۵", "آموزش برنامه‌نویسی لاراول", "خانۀ ما، شهرِ ما؟", "كتاب‌هاي تاريخي ايران", "راحت‌ترین راه"];

const languages = {
  en: {
    dir: "ltr",
    url: site,
    other: { lang: "fa", label: "فارسی" },
    title: "Laravel Sluggable FA — Persian and Finglish URL slugs",
    description:
      "Generate unique URL slugs from Persian titles in PHP, Go or Rust. Normalize Arabic and Persian letter variants and choose Persian or Finglish output.",
    titles: {
      install: "Install Laravel Sluggable FA in PHP, Go, or Rust",
      models: "Persian slugs for Laravel models",
      find: "Find a model by its Persian slug",
      text: "Make a slug from Persian text",
      settings: "Configure Laravel Sluggable FA",
      finglish: "Finglish slugs from Persian text",
      migrate: "Migrate to Laravel Sluggable FA from eloquent-sluggable or Persian Slug",
      upgrade: "Upgrade Laravel Sluggable FA",
      limits: "Limitations of Persian slugs",
    },
    groups: { "Get started": ["install", "models"], Usage: ["find", "text"], Configuration: ["settings", "finglish"], Reference: ["limits", "migrate", "upgrade"] },
    headline: "Persian slugs for Laravel in PHP, Go, and Rust",
    lead: "The same slug for every keyboard, in Persian letters or Finglish.",
    start: "Start with the install",
    choose: "Choose your language. Every example follows it.",
    tryIt: "Try a title",
    tryHint: "Type a title, or choose one.",
    arabic: "Arabic keyboard",
    styles: ["Persian letters", "Finglish"],
    copySlug: "Copy the slug",
    guess: "Not in the word list, so a guess:",
    own: "Add your own spelling",
    none: "A title needs a letter or a digit.",
    add: "Add it to your app",
    addLead: "One command, then a slug from any text or for every model.",
    model: "Add a slug to a model",
    does: "Features",
    features: [
      ["text", "One slug for every keyboard", "Arabic ي and ك, half-spaces, vowel marks, and Persian or Arabic digits don't change a slug."],
      ["finglish", "Persian letters or Finglish", "The package has a list of about 250 common words, and you may add your own."],
      ["models", "Unique slugs", "A duplicate slug gets -2, then -3. The database decides whether two slugs are equal."],
      ["models", "Links stay the same", "A slug doesn't change when its title does, unless you ask for a new one."],
      ["find", "Found from any keyboard", "A link that was typed with an Arabic keyboard finds its page too."],
      ["limits", "The same in three languages", "Go, Rust, and PHP are tested on the same titles."],
    ],
    index: "The guide",
    guide: "Guide",
    source: "GitHub",
    menuOfPackages: "Packages",
    packages: "All packages",
    family: "A Spirket package",
    brand: "Spirket",
    spirket: "https://spirket.github.io/",
    made: "Made by",
    author: "Morteza Negahi",
    skip: "Skip to content",
    search: "Search",
    searchFor: "Search the guide",
    nothing: "Nothing found.",
    language: "Code in",
    theme: "Switch between light and dark",
    menu: "Menu",
    copy: "Copy",
    copied: "Copied",
    markdown: "Copy as Markdown",
    onPage: "On this page",
    edit: "Edit this page",
    problem: "Report a problem",
    changes: "Changelog",
    note: "Note",
    warning: "Warning",
    previousPage: "Previous",
    nextPage: "Next",
  },
  fa: {
    dir: "rtl",
    url: `${site}fa/`,
    other: { lang: "en", label: "English" },
    title: "ساخت اسلاگ فارسی و فینگلیش در لاراول | Laravel Sluggable FA",
    description:
      "از عنوان فارسی مقاله یا محصول، اسلاگ یکتا بسازید. شیوهٔ نوشتن ی و ک عربی و فارسی را یکسان کنید و خروجی فارسی یا فینگلیش بگیرید.",
    titles: {
      install: "نصب Laravel Sluggable FA در PHP، Go یا Rust",
      models: "اسلاگ فارسی برای مدل‌های لاراول",
      find: "پیدا کردن مدل با اسلاگ فارسی",
      text: "ساخت اسلاگ از متن فارسی",
      settings: "تنظیمات Laravel Sluggable FA",
      finglish: "اسلاگ فینگلیش از متن فارسی",
      migrate: "مهاجرت از eloquent-sluggable و laravel-persian-slug به Laravel Sluggable FA",
      upgrade: "به‌روزرسانی Laravel Sluggable FA",
      limits: "محدودیت‌های اسلاگ فارسی",
    },
    groups: { شروع: ["install", "models"], استفاده: ["find", "text"], تنظیمات: ["settings", "finglish"], مرجع: ["limits", "migrate", "upgrade"] },
    headline: "اسلاگ فارسی برای لاراول در PHP، Go و Rust",
    lead: "اسلاگ یکسان برای همه‌ی کیبوردها، با حروف فارسی یا فینگلیش.",
    start: "شروع با نصب",
    choose: "زبان خود را انتخاب کنید. همه‌ی مثال‌ها با همان زبان نشان داده می‌شوند.",
    tryIt: "یک عنوان را امتحان کنید",
    tryHint: "عنوانی بنویسید یا یکی را انتخاب کنید.",
    arabic: "کیبورد عربی",
    styles: ["با حروف فارسی", "فینگلیش"],
    copySlug: "کپی اسلاگ",
    guess: "در فهرست کلمه‌ها نیست و حدس زده شده است:",
    own: "املای خودتان را اضافه کنید",
    none: "عنوان باید حرف یا رقم داشته باشد.",
    add: "به برنامه‌تان اضافه کنید",
    addLead: "با یک دستور نصب می‌شود و از هر متن یا برای هر مدل اسلاگ می‌سازد.",
    model: "افزودن اسلاگ به مدل",
    does: "امکانات پکیج",
    features: [
      ["text", "یک اسلاگ برای همه‌ی کیبوردها", "«ي» و «ك» عربی، نیم‌فاصله، اِعراب و رقم فارسی یا عربی اسلاگ را تغییر نمی‌دهند."],
      ["finglish", "حروف فارسی یا فینگلیش", "پکیج فهرستی از حدود ۲۵۰ کلمه‌ی پرکاربرد دارد و می‌توانید کلمه‌های خودتان را اضافه کنید."],
      ["models", "اسلاگ یکتا", "اسلاگ تکراری ‎-2‎ و بعدی ‎-3‎ می‌گیرد. برابر بودن را خود دیتابیس تعیین می‌کند."],
      ["models", "لینک ثابت", "با تغییر عنوان، اسلاگ تغییر نمی‌کند، مگر اینکه خودتان بخواهید."],
      ["find", "پیدا کردن با هر کیبورد", "لینکی که با کیبورد عربی نوشته شده باشد هم صفحه‌ی خود را پیدا می‌کند."],
      ["limits", "یکسان در هر سه زبان", "تست‌های Go، Rust و PHP از عنوان‌های یکسان استفاده می‌کنند."],
    ],
    index: "راهنما",
    guide: "راهنما",
    source: "گیت‌هاب",
    menuOfPackages: "پکیج‌ها",
    packages: "همه‌ی پکیج‌ها",
    family: "از پکیج‌های اسپرکت",
    brand: "اسپرکت",
    spirket: "https://spirket.github.io/fa/",
    made: "ساخته‌ی",
    author: "مرتضی نگهی",
    skip: "رفتن به محتوا",
    search: "جست‌وجو",
    searchFor: "جست‌وجو در راهنما",
    nothing: "چیزی پیدا نشد.",
    language: "زبان کد",
    theme: "تغییر حالت روشن و تیره",
    menu: "فهرست",
    copy: "کپی",
    copied: "کپی شد",
    markdown: "کپی به صورت Markdown",
    onPage: "در این صفحه",
    edit: "ویرایش این صفحه",
    problem: "گزارش مشکل",
    changes: "تغییرات نسخه‌ها",
    note: "نکته",
    warning: "هشدار",
    previousPage: "قبلی",
    nextPage: "بعدی",
  },
};

// The languages of the code, in the order of every menu. A new visitor sees the first one.
const codes = { rust: "Rust", go: "Go", php: "PHP" };
const firstCode = Object.keys(codes)[0];

const escape = (text) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Persian text reads from right to left inside code that doesn't, so each piece of it keeps to itself.
const highlight = (source, language) =>
  hljs
    .highlight(source, { language: { sh: "bash" }[language] ?? language })
    .value.replace(/(\/\/ )([^<\n]*[\u0600-\u06ff][^<\n]*)/g, '$1<bdi dir="rtl">$2</bdi>')
    .replace(/(<span class="hljs-string">)([^<]*[\u0600-\u06ff][^<]*)(<\/span>)/g, "$1<bdi>$2</bdi>$3");

const icon = (shape, kind = "") => `<svg class="icon ${kind}" viewBox="0 0 20 20" aria-hidden="true"><path d="${shape}"/></svg>`;
const icons = {
  search: icon("M9 15A6 6 0 1 0 9 3a6 6 0 0 0 0 12Zm4.5-1.5L17 17"),
  theme: icon("M10 17a7 7 0 1 0 0-14v14Zm0 0a7 7 0 0 1 0-14"),
  menu: icon("M3 6h14M3 10h14M3 14h14"),
  copy: icon("M7 7V3h10v10h-4M3 7h10v10H3z"),
  forward: icon("M4 10h12m-5-5 5 5-5 5", "arrow"),
  back: icon("m12 5-5 5 5 5", "arrow"),
};
// The mark of Spirket, and the flags beside the name of the other language, as on spirket.github.io.
const mark = `<svg class="mark" viewBox="0 0 32 32" aria-hidden="true"><path d="M5 3v10c0 8 3 13 8 15M27 3v10c0 8-3 13-8 15"/><path class="day" d="M13.75 7h4.5v13h-4.5z"/></svg>`;
const flags = {
  fa: `<svg class="flag" viewBox="0 0 24 16" aria-hidden="true"><path fill="#239f40" d="M0 0h24v5.4H0z"/><path fill="#fff" d="M0 5.4h24v5.2H0z"/><path fill="#da0000" d="M0 10.6h24V16H0z"/><circle cx="12" cy="8" r="1.5" fill="#da0000"/></svg>`,
  en: `<svg class="flag" viewBox="0 0 24 16" aria-hidden="true"><path fill="#012169" d="M0 0h24v16H0z"/><path stroke="#fff" stroke-width="3.2" d="m0 0 24 16M24 0 0 16"/><path stroke="#c8102e" stroke-width="1.3" d="m0 0 24 16M24 0 0 16"/><path stroke="#fff" stroke-width="5.4" d="M12 0v16M0 8h24"/><path stroke="#c8102e" stroke-width="3.2" d="M12 0v16M0 8h24"/></svg>`,
};

const copyButton = (text) => `<button type="button" class="copy" aria-label="${text.copy}" title="${text.copy}">${icons.copy}</button>`;

function languageSwitch(text, label = "") {
  return `<div class="switch" role="group" aria-label="${text.language}" dir="ltr">${Object.entries(codes)
    .map(([id, title]) => `<button type="button" data-code="${id}">${label}${title}</button>`)
    .join("")}</div>`;
}

// blocks reads the code of a guide: { go, rust, php } for a block in the three languages, or { only, language } for one.
function blocks(source) {
  const found = [];
  const body = source.replace(/(?:```[a-z]+(?: (?:go|rust|php))?\n[^]*?\n```\n*)+/g, (group) => {
    const parts = [...group.matchAll(/```([a-z]+)(?: (go|rust|php))?\n([^]*?)\n```/g)].map(([, language, tab, code]) => ({
      language,
      tab: tab ?? (language in codes ? language : undefined),
      code,
    }));
    // Two of the three languages are tabs too: the third one has nothing to add at that step.
    const tabs = parts.length > 1 && parts.every((part) => part.tab) && new Set(parts.map((part) => part.tab)).size === parts.length;
    return (tabs ? [parts] : parts.map((part) => [part]))
      .map((members) => {
        found.push(members);
        return `{{code ${found.length - 1}}}\n\n`;
      })
      .join("");
  });

  return { body, found };
}

// A block that starts with its file's name as a comment, such as "// bootstrap/app.go", shows the name above the code.
function named(code) {
  const [, file, rest] = code.match(/^(?:\/\/|#) ((?:[\w.-]+\/)*[\w.-]*\.(?:go|rs|php|env|toml|json))\n([^]*)$/) ?? [];
  return file ? [` data-file="${file}"`, rest] : ["", code];
}

// head is the bar above a block of code, with a tab for each language that the block has.
const head = (ids, text) =>
  `<div class="head" role="group" aria-label="${text.language}">${ids.map((id) => `<button type="button" data-code="${id}">${codes[id]}</button>`).join("")}</div>`;

function figure(members, text) {
  if (members.length === 1) {
    const [{ language, code }] = members;
    const [file, rest] = named(code);
    return `<figure class="code prompt" dir="ltr"><pre tabindex="0"${file}><code>${highlight(rest, language)}</code></pre>${copyButton(text)}</figure>`;
  }
  const panels = Object.keys(codes).filter((id) => members.some((member) => member.tab === id)).map((id) => {
    const { language, code } = members.find((member) => member.tab === id);
    const [file, rest] = named(code);
    return `<pre class="${id}" tabindex="0"${file}><code>${highlight(rest, language)}</code></pre>`;
  });

  return `<figure class="code" dir="ltr">${head(Object.keys(codes).filter((id) => members.some((member) => member.tab === id)), text)}${panels.join("")}${copyButton(text)}</figure>`;
}

// pagesOf splits a guide at its "##" headings.
function pagesOf(id) {
  const source = fs.readFileSync(path.join(__dirname, `${id}.md`), "utf8");
  const pages = source.split(/^(?=## )/m).map((part) => {
    const [, title, page, summary, body] = part.match(/^## (.*?) \{#([a-z-]+)\}\n\n> (.*)\n([^]*)$/);
    return { id: page, title, summary, body };
  });

  return Object.entries(languages[id].groups).flatMap(([group, members]) =>
    members.map((member) => ({ group, ...pages.find((page) => page.id === member) })),
  );
}

function article(page, text) {
  const contents = [];
  const { body: source, found } = blocks(page.body);
  const body = marked
    .parse(source)
    // "> [!NOTE]" and "> [!WARNING]", as GitHub writes them.
    .replace(/<blockquote>\s*<p>\[!(NOTE|WARNING|CAUTION)\]\s*([^]*?)<\/blockquote>/g, (_, mark, rest) => {
      const kind = mark === "NOTE" ? "note" : "warning";
      return `<div class="callout ${kind}" role="note"><strong>${text[kind]}</strong><p>${rest}</div>`;
    })
    .replace(/<h3>(.*?) \{#([a-z-]+)\}<\/h3>/g, (_, title, anchor) => {
      contents.push({ title, anchor });
      return `<h2 id="${anchor}"><a href="#${anchor}">${title}</a></h2>`;
    })
    .replace(/<p>\{\{code (\d+)\}\}<\/p>/g, (_, at) => figure(found[at], text))
    .replace(/<table>/g, '<div class="table" tabindex="0"><table>')
    .replace(/<\/table>/g, "</table></div>");
  if (/\{\{|\{#/.test(body)) throw new Error(`${page.id} has a mark that wasn't replaced`);

  return {
    contents,
    // A slug in Persian letters reads from right to left, and everything else in code from left to right.
    body: body.replace(/<code>([^<]*)/g, (_, code) => `<code dir="${/[\u0600-\u06ff]/.test(code) && !/[A-Za-z]/.test(code) ? "rtl" : "ltr"}">${code}`),
  };
}

// markdown is the page for a reader that isn't a browser.
const markdown = (page, text) =>
  `# ${text.titles[page.id]}\n\n${page.summary}\n${page.body.replace(/^### (.*?) \{#[a-z-]+\}$/gm, "## $1").replace(/^```([a-z]+) (?:go|rust|php)$/gm, "```$1")}`;

// sections are what the search looks through: each part of a page, without its marks.
function sections(page, body) {
  return body
    .split(/(?=<h2 id=")/)
    .map((part) => {
      const heading = part.match(/^<h2 id="([a-z-]+)"><a[^>]*>(.*?)<\/a><\/h2>/);
      const plain = part
        .slice(heading?.[0].length ?? 0)
        .replace(/<\/(p|td|th|li|pre|h2)>|<\/code>(?=<code)/g, " ")
        .replace(/<[^>]+>/g, "")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .replace(/&#(?:39|x27);/g, "'")
        .replace(/&amp;/g, "&")
        .replace(/\s+/g, " ")
        .trim();
      return {
        page: page.title,
        title: heading?.[2].replace(/<[^>]+>/g, "") ?? "",
        url: `${page.id}/${heading ? `#${heading[1]}` : ""}`,
        text: heading ? plain : `${page.summary} ${plain}`,
      };
    })
    .filter(({ text }) => text);
}

// linked is what search engines read about a page: https://schema.org in JSON-LD.
function linked(id, at, title, description) {
  const text = languages[id];
  const author = { "@type": "Person", "@id": `${person}#person`, name: languages.en.author, alternateName: languages.fa.author, url: person };
  const source = {
    "@type": "SoftwareSourceCode",
    "@id": `${site}#package`,
    name,
    alternateName: ["Laravel Sluggable FA", "Laravel Persian slug", "اسلاگ فارسی لاراول"],
    description: languages.en.description,
    url: site,
    codeRepository: repository,
    programmingLanguage: Object.values(codes),
    license: "https://opensource.org/license/mit",
    author,
  };
  const graph = at
    ? [
        { "@type": "TechArticle", headline: title, description, inLanguage: id, url: `${text.url}${at}`, author, about: { "@id": source["@id"] }, isPartOf: { "@id": `${text.url}#site` } },
        {
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name, item: text.url },
            { "@type": "ListItem", position: 2, name: title, item: `${text.url}${at}` },
          ],
        },
      ]
    : [{ "@type": "WebSite", "@id": `${text.url}#site`, name, alternateName: text.title, url: text.url, inLanguage: id }, source];

  return JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c");
}

// footer has the author, and the ways into the project.
function footer(id) {
  const text = languages[id];

  return `<footer><a class="family" href="${text.spirket}">${text.family}</a><span>${text.made} <a href="${person}" rel="author">${text.author}</a></span><a href="${text.spirket}packages/">${text.packages}</a><a href="${repository}">${text.source}</a><a href="${repository}/blob/main/LICENSE">MIT</a></footer>`;
}

function layout(id, { at = "", title, headline = title, description, kind, main }) {
  const text = languages[id];
  const up = "../".repeat((id === "fa") + (at !== ""));
  const home = at ? "../" : "./";
  // The way to the other language is in the bar, and in the menu of a narrow screen.
  const other = `<a class="other" href="${up}${text.other.lang === "fa" ? "fa/" : ""}${at || (text.other.lang === "fa" ? "" : "./")}" lang="${text.other.lang}" hreflang="${text.other.lang}">${flags[text.other.lang]}${text.other.label}</a>`;

  return `<!doctype html>
<html lang="${id}" dir="${text.dir}" data-code="${firstCode}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title}</title>
  <meta name="description" content="${escape(description)}">
  <meta name="author" content="${text.author}">
  <link rel="canonical" href="${text.url}${at}">
  <link rel="alternate" hreflang="en" href="${languages.en.url}${at}">
  <link rel="alternate" hreflang="fa" href="${languages.fa.url}${at}">
  <link rel="alternate" hreflang="x-default" href="${languages.en.url}${at}">
  <meta name="robots" content="max-image-preview:large">
  <meta property="og:type" content="${at ? "article" : "website"}">
  <meta property="og:site_name" content="${name}">
  <meta property="og:locale" content="${id === "fa" ? "fa_IR" : "en_US"}">
  <meta property="og:locale:alternate" content="${id === "fa" ? "en_US" : "fa_IR"}">
  <meta property="og:title" content="${escape(title)}">
  <meta property="og:description" content="${escape(description)}">
  <meta property="og:url" content="${text.url}${at}">
  <meta property="og:image" content="${site}images/social.jpg">
  <meta property="og:image:width" content="1280">
  <meta property="og:image:height" content="640">
  <meta property="og:image:alt" content="${escape(text.title)}">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="alternate" type="text/markdown" href="${text.url}${at}index.md">
  <script type="application/ld+json">${linked(id, at, headline, description)}</script>
  <link rel="icon" href="${up}images/icon.svg" type="image/svg+xml">
  <link rel="preload" href="${up}fonts/${id === "fa" ? "vazirmatn-arabic" : "schibsted-grotesk"}.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="${up}style.css?v=${version}">
  <script src="https://spirket.github.io/assets/packages-menu.js" defer></script>
  <script>try { document.documentElement.dataset.theme = localStorage.getItem("theme") ?? ""; const code = new URLSearchParams(location.search).get("code") ?? localStorage.getItem("code"); document.documentElement.dataset.code = ${JSON.stringify(Object.keys(codes)).replace(/"/g, "'")}.includes(code) ? code : "${firstCode}"; } catch {}</script>
  ${kind === "home" ? `<script src="${up}slug.js?v=${version}" defer></script>\n  ` : ""}<script src="${up}site.js?v=${version}" defer></script>
</head>
<body class="${kind}" data-home="${home}">
  <a class="skip" href="#content">${text.skip}</a>
  <header class="bar">
    <div class="inner">
      <div class="names"><a class="brand" href="${text.spirket}">${mark}<span>${text.brand}</span></a><i aria-hidden="true">/</i><a class="name" href="${home}" dir="ltr">${name}</a></div>
      <nav>
        <a href="${home}install/"${kind === "docs" ? ' aria-current="true"' : ""}>${text.guide}</a>
        <a href="${repository}">${text.source}</a>
        <spirket-packages lang="${id}" current="${name}"><a href="${text.spirket}packages/">${text.menuOfPackages}</a></spirket-packages>
      </nav>
      <div class="tools">
        <button type="button" class="search" aria-label="${text.search}">${icons.search}<span>${text.search}</span><kbd aria-hidden="true">/</kbd></button>
        <div class="code-in"><span>${text.language}</span>${languageSwitch(text)}</div>
        <button type="button" class="theme" aria-label="${text.theme}">${icons.theme}</button>
        ${other}
        ${kind === "docs" ? `<button type="button" class="menu" aria-expanded="false" aria-controls="menu" aria-label="${text.menu}">${icons.menu}</button>` : ""}
      </div>
    </div>
  </header>
${main.replace("<!--other-->", other)}
  <p class="unseen" role="status" data-copied="${text.copied}"></p>
  <dialog class="finder" aria-label="${text.searchFor}" data-nothing="${text.nothing}">
    <form method="dialog">${icons.search}<input type="search" placeholder="${text.searchFor}" aria-label="${text.searchFor}" autocomplete="off"><button aria-label="Esc">Esc</button></form>
    <ol></ol>
  </dialog>
</body>
</html>
`;
}

function homePage(id, pages) {
  const text = languages[id];
  const code = (page, at) => blocks(pages.find((one) => one.id === page).body).found[at];
  const guide = Object.keys(text.groups)
    .map((group) => {
      const items = pages.filter((page) => page.group === group).map((page) => `<li><a href="${page.id}/">${page.title}</a></li>`);
      return `<div><h3>${group}</h3><ul>${items.join("")}</ul></div>`;
    })
    .join("\n        ");
  const features = text.features
    .map(([page, title, line]) => `<li><a href="${page}/"><strong>${title}</strong><span>${line}</span></a></li>`)
    .join("\n        ");
  const install = code("install", 0)
    .map((member) => `<code class="${member.tab}">${escape(member.code)}</code>`)
    .join("");
  const first = slugs.finglish(examples[0]);
  const output = (label, value, kind) =>
    `<div class="made"><span>${label}</span><button type="button" class="output" data-slug="${kind}" aria-label="${text.copySlug}: ${label}" title="${text.copySlug}"><b ${kind === "persian" ? 'lang="fa" dir="rtl"' : 'dir="ltr"'}>${value}</b>${icons.copy}</button></div>`;
  const chips = examples
    .map((title, at) => `<button type="button" lang="fa" dir="rtl" data-title="${escape(title)}"${at === 3 ? ` title="${text.arabic}"` : ""}>${escape(title)}</button>`)
    .join("");

  return layout(id, {
    title: text.title,
    description: text.description,
    kind: "home",
    main: `  <main id="content">
    <section class="hero">
      <div class="promise">
        <h1>${text.headline}</h1>
        <p>${text.lead}</p>
        <a class="button" href="install/">${text.start}${icons.forward}</a>
      </div>
      <form class="demo" data-own="${text.own}" data-words="finglish/#words">
        <label for="title">${text.tryIt}</label>
        <span class="field"><input id="title" name="title" lang="fa" dir="auto" value="${escape(examples[0])}" placeholder="${escape(examples[0])}" autocomplete="off" spellcheck="false" enterkeyhint="done"></span>
        <div class="titles" role="group" aria-label="${text.tryHint}">${chips}</div>
        <div class="results" aria-live="polite">
          ${output(text.styles[0], slugs.persian(examples[0]), "persian")}
          ${output(text.styles[1], first.slug, "finglish")}
          <p class="guess" data-label="${text.guess}" hidden></p>
          <p class="none" hidden>${text.none}</p>
        </div>
      </form>
    </section>
    <section class="day add">
      <div>
        <h2>${text.add}</h2>
        <p>${text.addLead}</p>
        <p class="more"><a href="install/">${text.start}${icons.forward}</a><a href="models/">${text.model}${icons.forward}</a></p>
      </div>
      <div class="try">
        <p>${text.choose}</p>
        ${languageSwitch(text, "Laravel ")}
        <div class="command" dir="ltr">${install}${copyButton(text)}</div>
        ${figure(code("text", 0), text)}
      </div>
    </section>
    <section class="does">
      <h2>${text.does}</h2>
      <ul>
        ${features}
      </ul>
    </section>
    <section class="index" id="guide">
      <h2>${text.index}</h2>
      <div>
        ${guide}
      </div>
    </section>
    ${footer(id)}
  </main>`,
  });
}

function docsPage(id, pages, index) {
  const text = languages[id];
  const page = pages[index];
  const { contents, body } = article(page, text);
  const menu = Object.keys(text.groups)
    .map((group) => {
      const items = pages
        .filter((one) => one.group === group)
        .map((one) => `<li><a href="../${one.id}/"${one === page ? ' aria-current="page"' : ""}>${one.title}</a></li>`);
      return `<strong>${group}</strong><ul>${items.join("")}</ul>`;
    })
    .join("\n        ");
  const toc = contents.map(({ title, anchor }) => `<li><a href="#${anchor}">${title}</a></li>`).join("");
  const step = (one, label, kind) =>
    one ? `<a class="${kind}" href="../${one.id}/"><span>${label}</span><strong>${one.title}</strong></a>` : "<span></span>";

  return layout(id, {
    at: `${page.id}/`,
    title: `${text.titles[page.id]} | Laravel Sluggable FA`,
    headline: text.titles[page.id],
    description: page.summary,
    kind: "docs",
    main: `  <div class="columns">
    <aside id="menu">
      <p class="ways"><a class="all" href="${text.spirket}packages/">${icons.back}${text.packages}</a><!--other--></p>
      <nav aria-label="${text.guide}">
        ${menu}
      </nav>
    </aside>
    <main id="content">
      <p class="crumb"><a href="../" dir="ltr">laravel-sluggable-fa</a><i aria-hidden="true">/</i><span>${page.group}</span></p>
      <h1>${text.titles[page.id]}</h1>
      <p class="lead">${page.summary}</p>
      ${contents.length > 1 ? `<details class="jump"><summary>${text.onPage}</summary><ul>${toc}</ul></details>` : ""}
      <div class="text">
${body}
      </div>
      <p class="help"><a href="${repository}/edit/main/${`tools/docs/${id}.md`}">${text.edit}</a><a href="${repository}/issues/new?title=${encodeURIComponent(`Docs: ${page.id}`)}">${text.problem}</a><a href="${repository}/blob/main/CHANGELOG.md">${text.changes}</a></p>
      <nav class="steps" aria-label="${text.previousPage} / ${text.nextPage}">${step(pages[index - 1], text.previousPage, "previous")}${step(pages[index + 1], text.nextPage, "next")}</nav>
      ${footer(id)}
    </main>
    <div class="side">
      <button type="button" class="markdown">${icons.copy}<span>${text.markdown}</span></button>
      ${contents.length > 1 ? `<nav class="toc" aria-label="${text.onPage}"><strong>${text.onPage}</strong><ul>${toc}</ul></nav>` : ""}
    </div>
  </div>`,
  });
}

const addresses = [""];
const index = [];
for (const id of Object.keys(languages)) {
  const text = languages[id];
  const root = id === "en" ? docs : path.join(docs, id);
  const pages = pagesOf(id);
  // A Latin word in a Persian line is written between two left-to-right marks. Beside a dot or a dash a browser
  // doesn't obey them, so in a page they become an element that keeps the word's own order.
  const isolate = (html) => html.replace(/(<(script|style|title)\b[\s\S]*?<\/\2>)|(<[^>]*>)|\u200e([^\u200e<>]{1,40})\u200e/g, (all, block, name, tag, word) => block ?? tag ?? `<bdi dir="ltr">${word}</bdi>`);
  const write = (file, content) => {
    fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    fs.writeFileSync(path.join(root, file), file.endsWith(".html") ? isolate(content) : content);
  };
  const list = pages.map((page) => `- [${text.titles[page.id]}](${text.url}${page.id}/index.md): ${page.summary}`).join("\n");

  write("index.html", homePage(id, pages));
  write("index.md", `# ${text.title}\n\n${text.description}\n\n${text.lead}\n\n${list}\n`);
  pages.forEach((page, at) => {
    write(`${page.id}/index.html`, docsPage(id, pages, at));
    write(`${page.id}/index.md`, markdown(page, text));
    if (id === "en") addresses.push(`${page.id}/`);
  });
  index.push(`## ${text.index}\n\n${list}`);
  write("search.json", JSON.stringify(pages.flatMap((page) => sections(page, article(page, text).body))));
}

// llms.txt lists the pages for language models, as https://llmstxt.org describes.
fs.writeFileSync(
  path.join(docs, "llms.txt"),
  `# ${name}\n\n> ${languages.en.description}\n\n${index.join("\n\n")}\n\n## Source\n\n- [Repository](${repository})\n- Author: ${languages.en.author}\n`,
);

const alternates = (at) =>
  [
    ["en", languages.en.url],
    ["fa", languages.fa.url],
    ["x-default", languages.en.url],
  ]
    .map(([language, url]) => `    <xhtml:link rel="alternate" hreflang="${language}" href="${url}${at}"/>`)
    .join("\n");
fs.writeFileSync(
  path.join(docs, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${Object.values(languages)
  .flatMap(({ url }) => addresses.map((at) => `  <url>\n    <loc>${url}${at}</loc>\n${alternates(at)}\n  </url>`))
  .join("\n")}
</urlset>
`,
);

// GitHub Pages shows 404.html at any depth, so its links are whole addresses.
fs.writeFileSync(
  path.join(docs, "404.html"),
  `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex">
  <title>Page not found | Laravel Sluggable FA</title>
  <link rel="icon" href="${site}images/icon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="${site}style.css?v=${version}">
</head>
<body class="lost">
  <main>
    <h1>No page has this slug</h1>
    <p><a class="button" href="${site}">Go to the first page${icons.forward}</a></p>
    <p lang="fa" dir="rtl"><a href="${languages.fa.url}">این صفحه وجود ندارد. رفتن به صفحه‌ی اول</a></p>
  </main>
</body>
</html>
`,
);
