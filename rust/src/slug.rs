use laravel::str::Str;

use crate::config::{Settings, settings};
use crate::letters::{ALEF, ALEF_MADD, HALF_SPACE, HAMZA, Kind, MADDA, YEH, YEH_HAMZA, fold, is_latin, lam_alef};

/// The alphabet that a slug is written in.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum Style {
    /// Keeps the Persian letters: قیمت-طلا.
    #[default]
    Persian,
    /// Writes the Persian words in Latin letters: gheymat-tala.
    Finglish,
}

/// Returns the slug of a text, in the style and with the separator and maximum length of the
/// settings. It is empty when the text has no letters or digits.
///
/// ```
/// assert_eq!(laravel_sluggable_fa::slug("كتاب‌هاي تاريخي ۱۴۰۵"), "کتاب-های-تاریخی-1405");
/// ```
#[must_use]
pub fn slug(text: &str) -> String {
    let settings = settings();

    settings.slug(text, settings.style, &settings.separator, settings.max_length)
}

/// The same as [`slug`] in Latin letters, whatever the settings say.
///
/// ```
/// assert_eq!(laravel_sluggable_fa::finglish("قیمت طلا در ۱۴۰۵"), "gheymat-tala-dar-1405");
/// ```
#[must_use]
pub fn finglish(text: &str) -> String {
    let settings = settings();

    settings.slug(text, Style::Finglish, &settings.separator, settings.max_length)
}

impl Settings {
    pub fn slug(&self, text: &str, style: Style, separator: &str, max_length: usize) -> String {
        let mut words = split(text);
        if style == Style::Finglish {
            words = self.spellings.latin(&words);
        }
        let mut slug = words.join(separator);
        if style == Style::Persian && self.persian_digits {
            slug = slug
                .chars()
                .map(|c| match c.to_digit(10) {
                    Some(digit) => char::from_u32('۰' as u32 + digit).unwrap_or(c),
                    None => c,
                })
                .collect();
        }

        shorten(&slug, separator, max_length)
    }
}

/// Returns the words of a text in lower case, with one character for each letter that has several.
pub fn split(text: &str) -> Vec<String> {
    let mut words: Vec<String> = Vec::new();
    let mut word = String::new();
    // Whether a half-space is before the word.
    let mut joined = false;
    for c in text.chars() {
        if let Some(second) = lam_alef(c) {
            word.push('ل');
            word.push(second);
            continue;
        }
        match fold(c) {
            Kind::Splits => {
                let joins = c == HALF_SPACE && !word.is_empty();
                end(&mut words, &mut word, joined);
                joined = joins;
            }
            // An آ or ئ can arrive as two characters.
            Kind::Skips => {
                let whole = match (word.chars().next_back(), c) {
                    (Some(ALEF), MADDA) => ALEF_MADD,
                    (Some(YEH), HAMZA) => YEH_HAMZA,
                    _ => continue,
                };
                word.pop();
                word.push(whole);
            }
            Kind::Stays(c) if is_latin(c) => {
                // Some letters, such as ə, have only a punctuation mark there, so they stay.
                let plain = c.to_string().ascii().to_lowercase();
                if !plain.is_empty() && plain.chars().all(|c| c.is_ascii_alphanumeric()) {
                    word.push_str(&plain);
                } else {
                    word.extend(c.to_lowercase());
                }
            }
            Kind::Stays(c) => word.extend(c.to_lowercase()),
        }
    }
    end(&mut words, &mut word, joined);

    words
}

fn end(words: &mut Vec<String>, word: &mut String, joined: bool) {
    // The ی of خانه‌ی ما is only a sound between two words, which خانۀ ما and خانه ما write in
    // other ways.
    if joined && word == "ی" && words.last().is_some_and(|last| last.ends_with('ه')) {
        word.clear();
    }
    if !word.is_empty() {
        words.push(std::mem::take(word));
    }
}

/// Cuts a text to at most `length` characters, after a whole word where it can.
pub fn shorten(text: &str, separator: &str, length: usize) -> String {
    let Some((end, _)) = text.char_indices().nth(length) else {
        return text.to_owned();
    };
    let short = &text[..end];
    if text[end..].starts_with(separator) {
        return short.to_owned();
    }

    match short.rfind(separator) {
        Some(i) if i > 0 => short[..i].to_owned(),
        _ => short.to_owned(),
    }
}
