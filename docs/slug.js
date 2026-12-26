// The rules of the package in JavaScript, for the box on the first page where a visitor tries a title.
// build.js writes it to docs/slug.js with words.json inside, and first compares it with testdata/slugs.json.
// The package is what an application runs: this file follows letters.go, slug.go, and finglish.go.
(function (root) {
  const words = {
  "آب": "ab",
  "آبان": "aban",
  "آتش": "atash",
  "آدرس": "adres",
  "آذر": "azar",
  "آرایش": "arayesh",
  "آزاد": "azad",
  "آزمون": "azmoon",
  "آسان": "asan",
  "آسمان": "aseman",
  "آشپزخانه": "ashpazkhane",
  "آشپزی": "ashpazi",
  "آموزش": "amoozesh",
  "آموزشی": "amoozeshi",
  "آنلاین": "online",
  "آینده": "ayande",
  "ابزار": "abzar",
  "اتاق": "otagh",
  "اجاره": "ejare",
  "اجتماعی": "ejtemaei",
  "اخبار": "akhbar",
  "ارز": "arz",
  "ارزان": "arzan",
  "ارزش": "arzesh",
  "ارسال": "ersal",
  "از": "az",
  "ازدواج": "ezdevaj",
  "استان": "ostan",
  "استخدام": "estekhdam",
  "استفاده": "estefade",
  "اسفند": "esfand",
  "اسلامی": "eslami",
  "اصفهان": "esfahan",
  "اصلی": "asli",
  "اطلاعات": "etelaat",
  "اقتصاد": "eghtesad",
  "اقتصادی": "eghtesadi",
  "امروز": "emrooz",
  "امن": "amn",
  "امنیت": "amniat",
  "انتخاب": "entekhab",
  "اندروید": "android",
  "انسان": "ensan",
  "انگلیسی": "englisi",
  "اول": "aval",
  "اینترنت": "internet",
  "اینترنتی": "interneti",
  "با": "ba",
  "بازار": "bazar",
  "بازی": "bazi",
  "بانک": "bank",
  "بدون": "bedoone",
  "بر": "bar",
  "برای": "baraye",
  "برنامه": "barname",
  "برنامه‌نویسی": "barnamenevisi",
  "برنج": "berenj",
  "بزرگ": "bozorg",
  "بلیط": "belit",
  "به": "be",
  "بهار": "bahar",
  "بهترین": "behtarin",
  "بهمن": "bahman",
  "بورس": "boors",
  "بیمه": "bime",
  "تابستان": "tabestan",
  "تاریخ": "tarikh",
  "تاریخی": "tarikhi",
  "تبریز": "tabriz",
  "تحلیل": "tahlil",
  "تخفیف": "takhfif",
  "ترجمه": "tarjome",
  "تست": "test",
  "تعمیر": "tamir",
  "تلفن": "telefon",
  "تهران": "tehran",
  "توسعه": "tosee",
  "تولید": "tolid",
  "تیر": "tir",
  "جدید": "jadid",
  "جشنواره": "jashnvare",
  "جمعه": "jome",
  "جهان": "jahan",
  "حقوق": "hoghoogh",
  "خانه": "khane",
  "خبر": "khabar",
  "خدمات": "khadamat",
  "خرداد": "khordad",
  "خرید": "kharid",
  "خوب": "khoob",
  "خودرو": "khodro",
  "داستان": "dastan",
  "دانش": "danesh",
  "دانشجو": "daneshjoo",
  "دانشگاه": "daneshgah",
  "دانلود": "download",
  "دختر": "dokhtar",
  "در": "dar",
  "درباره": "darbare",
  "درس": "dars",
  "درمان": "darman",
  "دستگاه": "dastgah",
  "دلار": "dollar",
  "دنیا": "donya",
  "دو": "do",
  "دوربین": "doorbin",
  "دوره": "dore",
  "دوست": "doost",
  "دکتر": "doktor",
  "دی": "dey",
  "راهنما": "rahnama",
  "راهنمای": "rahnamaye",
  "رایگان": "raygan",
  "رستوران": "restoran",
  "رنگ": "rang",
  "روز": "rooz",
  "روش": "ravesh",
  "زبان": "zaban",
  "زمستان": "zemestan",
  "زمین": "zamin",
  "زن": "zan",
  "زندگی": "zendegi",
  "زیبا": "ziba",
  "ساخت": "sakht",
  "ساعت": "saat",
  "سال": "sal",
  "سامسونگ": "samsung",
  "سایت": "site",
  "سبز": "sabz",
  "سرویس": "service",
  "سفر": "safar",
  "سفید": "sefid",
  "سلام": "salam",
  "سلامت": "salamat",
  "سه": "se",
  "سکه": "sekke",
  "سیاسی": "siasi",
  "سیاه": "siah",
  "سیستم": "system",
  "شب": "shab",
  "شرکت": "sherkat",
  "شش": "shesh",
  "شغل": "shoghl",
  "شما": "shoma",
  "شهر": "shahr",
  "شهریور": "shahrivar",
  "شیراز": "shiraz",
  "صنعت": "sanat",
  "طراحی": "tarahi",
  "طلا": "tala",
  "علم": "elm",
  "علمی": "elmi",
  "علوم": "oloom",
  "عمومی": "omoomi",
  "عکس": "aks",
  "غذا": "ghaza",
  "فارسی": "farsi",
  "فرش": "farsh",
  "فرهنگ": "farhang",
  "فرهنگی": "farhangi",
  "فروردین": "farvardin",
  "فروش": "foroosh",
  "فروشگاه": "forooshgah",
  "فناوری": "fanavari",
  "فنون": "fonoon",
  "فنی": "fani",
  "فیلم": "film",
  "قانون": "ghanoon",
  "قرمز": "ghermez",
  "قیمت": "gheymat",
  "لاراول": "laravel",
  "لباس": "lebas",
  "لپ‌تاپ": "laptop",
  "مادر": "madar",
  "ماشین": "mashin",
  "مبل": "mobl",
  "محصول": "mahsool",
  "محصولات": "mahsoolat",
  "مدرسه": "madrese",
  "مدل": "model",
  "مدیریت": "modiriat",
  "مرد": "mard",
  "مرداد": "mordad",
  "مردانه": "mardane",
  "مرکز": "markaz",
  "مسئله": "masale",
  "مشاوره": "moshavere",
  "مشهد": "mashhad",
  "معرفی": "moarefi",
  "مقاله": "maghale",
  "من": "man",
  "مهر": "mehr",
  "موبایل": "mobile",
  "موثر": "moaser",
  "موسیقی": "moosighi",
  "می": "mi",
  "ناخن": "nakhon",
  "نرم": "narm",
  "نقد": "naghd",
  "نقره": "noghre",
  "نه": "na",
  "نو": "no",
  "نوروز": "norooz",
  "نکته": "nokte",
  "های": "haye",
  "هزار": "hezar",
  "هشت": "hasht",
  "هفت": "haft",
  "هنر": "honar",
  "هوش": "hoosh",
  "هوشمند": "hooshmand",
  "و": "va",
  "وب": "web",
  "ورزش": "varzesh",
  "ورزشی": "varzeshi",
  "ویژه": "vije",
  "پاسخ": "pasokh",
  "پدر": "pedar",
  "پرداخت": "pardakht",
  "پروژه": "proje",
  "پزشک": "pezeshk",
  "پزشکی": "pezeshki",
  "پسر": "pesar",
  "پنج": "panj",
  "پوست": "poost",
  "پوشاک": "pooshak",
  "پول": "pool",
  "پیراهن": "pirahan",
  "چاپ": "chap",
  "چرا": "chera",
  "چطور": "chetor",
  "چهار": "chahar",
  "چگونه": "chegoone",
  "کار": "kar",
  "کامپیوتر": "computer",
  "کتاب": "ketab",
  "کد": "code",
  "کرمان": "kerman",
  "کشور": "keshvar",
  "کفش": "kafsh",
  "کلاس": "kelas",
  "که": "ke",
  "کودک": "koodak",
  "کوچک": "koochak",
  "کیف": "kif",
  "گرم": "garm",
  "گل": "gol",
  "گوشی": "gooshi",
  "یک": "yek"
};

  const ALEF = "ا", ALEF_MADD = "آ", YEH = "ی", YEH_HAMZA = "ئ", MADDA = "\u0653", HAMZA = "\u0654", HALF_SPACE = "\u200c";
  const STAYS = 0, SKIPS = 1, SPLITS = 2;

  const folds = {
    "ي": YEH, "ى": YEH, "ې": YEH, "ے": YEH,
    "ك": "ک", "ڪ": "ک",
    "ة": "ه", "ۀ": "ه", "ۂ": "ه", "ۃ": "ه", "ہ": "ه", "ھ": "ه", "ە": "ه",
    "أ": ALEF, "إ": ALEF, "ٱ": ALEF,
    "ؤ": "و",
  };
  const shapes = [
    [0xfb56, 0xfb59, "پ"], [0xfb7a, 0xfb7d, "چ"], [0xfb8a, 0xfb8b, "ژ"], [0xfb8e, 0xfb91, "ک"],
    [0xfb92, 0xfb95, "گ"], [0xfba4, 0xfbad, "ه"], [0xfbfc, 0xfbff, YEH], [0xfe81, 0xfe82, ALEF_MADD],
    [0xfe83, 0xfe84, ALEF], [0xfe85, 0xfe86, "و"], [0xfe87, 0xfe88, ALEF], [0xfe89, 0xfe8c, YEH_HAMZA],
    [0xfe8d, 0xfe8e, ALEF], [0xfe8f, 0xfe92, "ب"], [0xfe93, 0xfe94, "ه"], [0xfe95, 0xfe98, "ت"],
    [0xfe99, 0xfe9c, "ث"], [0xfe9d, 0xfea0, "ج"], [0xfea1, 0xfea4, "ح"], [0xfea5, 0xfea8, "خ"],
    [0xfea9, 0xfeaa, "د"], [0xfeab, 0xfeac, "ذ"], [0xfead, 0xfeae, "ر"], [0xfeaf, 0xfeb0, "ز"],
    [0xfeb1, 0xfeb4, "س"], [0xfeb5, 0xfeb8, "ش"], [0xfeb9, 0xfebc, "ص"], [0xfebd, 0xfec0, "ض"],
    [0xfec1, 0xfec4, "ط"], [0xfec5, 0xfec8, "ظ"], [0xfec9, 0xfecc, "ع"], [0xfecd, 0xfed0, "غ"],
    [0xfed1, 0xfed4, "ف"], [0xfed5, 0xfed8, "ق"], [0xfed9, 0xfedc, "ک"], [0xfedd, 0xfee0, "ل"],
    [0xfee1, 0xfee4, "م"], [0xfee5, 0xfee8, "ن"], [0xfee9, 0xfeec, "ه"], [0xfeed, 0xfeee, "و"],
    [0xfeef, 0xfef4, YEH],
  ];
  const between = (r, first, last) => r >= first && r <= last;

  // ignored: an accent, a vowel mark, a stretched line, an apostrophe, or a character that isn't seen.
  const ignored = (r) =>
    between(r, 0x0300, 0x036f) || between(r, 0x0610, 0x061a) || between(r, 0x064b, 0x065f) || r === 0x0670 ||
    between(r, 0x06d6, 0x06dc) || between(r, 0x06df, 0x06e8) || between(r, 0x06ea, 0x06ed) ||
    r === 0x0640 || r === 0x066c || r === 0x2018 || r === 0x2019 || r === 0x02bc ||
    r === 0x00ad || r === 0x061c || between(r, 0x200d, 0x200f) || between(r, 0x202a, 0x202e) ||
    between(r, 0x2060, 0x2069) || between(r, 0xfe00, 0xfe0f) || r === 0xfeff;
  const isLatin = (r) => between(r, 0xc0, 0x24f) || between(r, 0x1e00, 0x1eff);
  const isArabic = (character) => between(character.codePointAt(0), 0x0600, 0x06ff);
  const isLongVowel = (character) => character === ALEF || character === ALEF_MADD || character === "و";

  // ascii writes accented Latin letters without their accents. The package uses Laravel's own conversion,
  // which knows more alphabets than this.
  const others = { "ß": "ss", "æ": "ae", "œ": "oe", "ø": "o", "đ": "d", "ð": "d", "þ": "th", "ł": "l", "ı": "i", "ħ": "h" };
  const ascii = (text) =>
    Array.from(text.toLowerCase(), (character) => others[character] ?? character.normalize("NFD").replace(/[\u0300-\u036f]/g, "")).join("").replace(/[^\x00-\x7f]/g, "");

  function fold(character) {
    const r = character.codePointAt(0);
    if (r < 0x80) {
      if (between(r, 97, 122) || between(r, 48, 57)) return [character, STAYS];
      if (between(r, 65, 90)) return [character.toLowerCase(), STAYS];
      return [character, character === "'" ? SKIPS : SPLITS];
    }
    if (between(r, 0x06f0, 0x06f9)) return [String(r - 0x06f0), STAYS];
    if (between(r, 0x0660, 0x0669)) return [String(r - 0x0660), STAYS];
    if (ignored(r)) return [character, SKIPS];
    if (between(r, 0xfb50, 0xfefc)) {
      const shape = shapes.find(([first, last]) => between(r, first, last));
      if (shape) return [shape[2], STAYS];
    }
    if (folds[character]) return [folds[character], STAYS];
    if (/[\p{L}\p{M}\p{N}]/u.test(character)) return [character.toLowerCase(), STAYS];

    return [character, SPLITS];
  }

  // split returns the words of text in lower case, with one character for each letter that has several.
  function split(text) {
    const found = [];
    let word = [];
    let joined = false;
    const end = () => {
      // The ی of خانه‌ی ما is only a sound between two words.
      if (joined && word.join("") === YEH && found[found.length - 1].endsWith("ه")) word = [];
      if (word.length) found.push(word.join(""));
      word = [];
    };
    for (const character of text) {
      const r = character.codePointAt(0);
      if (between(r, 0xfef5, 0xfefc)) {
        word.push("ل", r <= 0xfef6 ? ALEF_MADD : ALEF);
        continue;
      }
      const [folded, kind] = fold(character);
      if (kind === SPLITS) {
        const joins = character === HALF_SPACE && word.length > 0;
        end();
        joined = joins;
      } else if (kind === SKIPS) {
        const last = word.length - 1;
        if (last >= 0 && character === MADDA && word[last] === ALEF) word[last] = ALEF_MADD;
        else if (last >= 0 && character === HAMZA && word[last] === YEH) word[last] = YEH_HAMZA;
      } else if (isLatin(folded.codePointAt(0))) {
        word.push(...ascii(folded));
      } else {
        word.push(folded);
      }
    }
    end();

    return found;
  }

  function shorten(text, separator, length) {
    const characters = Array.from(text);
    if (length <= 0 || characters.length <= length) return text;
    const short = characters.slice(0, length).join("");
    if (characters.slice(length).join("").startsWith(separator)) return short;
    const at = short.lastIndexOf(separator);

    return at > 0 ? short.slice(0, at) : short;
  }

  const spellings = {};
  let longest = 0;
  for (const [word, latin] of Object.entries(words)) {
    const key = split(word);
    spellings[key.join(" ")] = split(latin).join(" ");
    longest = Math.max(longest, key.length);
  }
  const known = (text) => (Object.hasOwn(spellings, text) ? spellings[text] : "");

  const consonants = {
    "ب": "b", "پ": "p", "ت": "t", "ث": "s", "ج": "j", "چ": "ch", "ح": "h", "خ": "kh", "د": "d", "ذ": "z",
    "ر": "r", "ز": "z", "ژ": "zh", "س": "s", "ش": "sh", "ص": "s", "ض": "z", "ط": "t", "ظ": "z", "غ": "gh",
    "ف": "f", "ق": "gh", "ک": "k", "گ": "g", "ل": "l", "م": "m", "ن": "n", "ه": "h",
    "ڤ": "v", "ڕ": "r", "ڵ": "l", "ٹ": "t", "ڈ": "d", "ڑ": "r", "ں": "n",
  };

  // romanize guesses the short vowels that Persian leaves out.
  function romanize(word) {
    let out = "";
    let run = 0;
    let start = true;
    const vowel = (text) => {
      out += text;
      run = 0;
      start = false;
    };
    const consonant = (text) => {
      if (run === 2 || (run === 1 && start)) vowel("a");
      out += text;
      run++;
    };
    for (let i = 0; i < word.length; i++) {
      const r = word[i], before = word[i - 1], after = word[i + 1];
      const first = i === 0, last = i === word.length - 1;
      if (r === ALEF) {
        if (first && after === YEH && word.length > 2) { vowel("i"); i++; }
        else if (first && after === "و" && word.length > 2) { vowel("o"); i++; }
        else vowel("a");
      } else if (r === ALEF_MADD) {
        vowel("a");
      } else if (r === "و") {
        if (before === "خ" && after === ALEF) continue;
        if (first || isLongVowel(before) || isLongVowel(after) || before === YEH) consonant("v");
        else vowel("o");
      } else if (r === YEH) {
        if (first || isLongVowel(before) || after === ALEF) consonant("y");
        else vowel("i");
      } else if (r === "ه") {
        if (last && run > 0) vowel("e");
        else consonant("h");
      } else if (r === "ع") {
        if (!last && !isLongVowel(after) && after !== YEH) vowel("a");
      } else if (r === YEH_HAMZA || r === "ێ") {
        vowel("e");
      } else if (r === "ۆ") {
        vowel("o");
      } else if (consonants[r]) {
        consonant(consonants[r]);
      }
    }

    return out;
  }

  // latinWord writes a word that isn't in the list, and adds its guessed parts to guessed.
  function latinWord(word, guessed) {
    const characters = Array.from(word);
    let out = "";
    for (let i = 0; i < characters.length; ) {
      let end = i;
      while (end < characters.length && isArabic(characters[end]) === isArabic(characters[i])) end++;
      const part = characters.slice(i, end).join("");
      if (!isArabic(characters[i])) out += ascii(part);
      else if (known(part) && !known(part).includes(" ")) out += known(part);
      else {
        const latin = romanize(characters.slice(i, end));
        if (latin) guessed.push([part, latin]);
        out += latin;
      }
      i = end;
    }

    return split(out).join("");
  }

  const SEPARATOR = "-", LENGTH = 200;

  root.spirketSlug = {
    // persian is the slug of text in Persian letters, with the package's own settings.
    persian: (text) => shorten(split(text).join(SEPARATOR), SEPARATOR, LENGTH),
    // finglish is the slug in Latin letters, and the words that aren't in the list: [word, guess].
    finglish(text) {
      const found = split(text);
      const out = [];
      const guessed = [];
      next: for (let i = 0; i < found.length; ) {
        for (let n = Math.min(longest, found.length - i); n > 0; n--) {
          const latin = known(found.slice(i, i + n).join(" "));
          if (latin) {
            out.push(...latin.split(" "));
            i += n;
            continue next;
          }
        }
        const word = latinWord(found[i], guessed);
        if (word) out.push(word);
        i++;
      }

      return { slug: shorten(out.join(SEPARATOR), SEPARATOR, LENGTH), guessed };
    },
  };
})(typeof window === "undefined" ? globalThis : window);
