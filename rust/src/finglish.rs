use std::collections::BTreeMap;

use laravel::str::Str;

use crate::Error;
use crate::letters::{ALEF, ALEF_MADD, YEH, YEH_HAMZA, is_arabic};
use crate::slug::split;

const WORD_LIST: &str = include_str!("../words.json");

/// The words that are written in Latin letters in a set way. A key is one word or a few, with a
/// space between them.
#[derive(Debug)]
pub struct Spellings {
    latin: BTreeMap<String, String>,
    /// The number of words in the longest key.
    longest: usize,
}

impl Spellings {
    /// Returns the included words with the changes of an application.
    pub fn new(changes: &BTreeMap<String, String>) -> Result<Self, Error> {
        let included: BTreeMap<String, String> = serde_json::from_str(WORD_LIST).expect("words.json should be valid");
        let mut spellings = Self {
            latin: BTreeMap::new(),
            longest: 0,
        };
        for (word, latin) in included.iter().chain(changes) {
            let (key, value) = (split(word), split(latin));
            if key.is_empty() || value.is_empty() {
                return Err(Error::new(format!(
                    "the word `{word}` can't be written as `{latin}`: both need a letter or a digit"
                )));
            }
            spellings.longest = spellings.longest.max(key.len());
            spellings.latin.insert(key.join(" "), value.join(" "));
        }

        Ok(spellings)
    }

    /// Writes words in Latin letters.
    pub fn latin(&self, words: &[String]) -> Vec<String> {
        let mut out = Vec::with_capacity(words.len());
        let mut rest = words;
        while let Some(first) = rest.first() {
            let known = (1..=self.longest.min(rest.len()))
                .rev()
                .find_map(|n| Some((n, self.latin.get(&rest[..n].join(" "))?)));
            if let Some((n, text)) = known {
                out.extend(text.split(' ').map(str::to_owned));
                rest = &rest[n..];
                continue;
            }
            let word = self.word(first);
            if !word.is_empty() {
                out.push(word);
            }
            rest = &rest[1..];
        }

        out
    }

    /// Writes a word that isn't in the list, which can have digits and Latin letters next to the
    /// Persian ones.
    fn word(&self, word: &str) -> String {
        let letters: Vec<char> = word.chars().collect();
        let mut out = String::new();
        for part in letters.chunk_by(|a, b| is_arabic(*a) == is_arabic(*b)) {
            let text: String = part.iter().collect();
            if !is_arabic(part[0]) {
                out.push_str(&text.ascii());
            } else if let Some(known) = self.latin.get(&text).filter(|known| !known.contains(' ')) {
                out.push_str(known);
            } else {
                out.push_str(&romanize(part));
            }
        }

        split(&out).concat()
    }
}

/// Latin letters, with what the last ones were.
#[derive(Default)]
struct Latin {
    text: String,
    /// The consonants since the last vowel.
    run: usize,
    has_vowel: bool,
}

impl Latin {
    fn vowel(&mut self, text: &str) {
        self.text.push_str(text);
        self.run = 0;
        self.has_vowel = true;
    }

    fn consonant(&mut self, text: &str) {
        if self.run == 2 || self.run == 1 && !self.has_vowel {
            self.vowel("a");
        }
        self.text.push_str(text);
        self.run += 1;
    }
}

/// Writes a Persian word in Latin letters. Persian leaves its short vowels out, so this guesses
/// them: it puts an "a" where three consonants would meet, or two at the start. The word list has
/// the words that this gets wrong.
fn romanize(word: &[char]) -> String {
    let is_long_vowel = |c: Option<char>| matches!(c, Some(ALEF | ALEF_MADD | 'و'));
    let mut out = Latin::default();
    let mut i = 0;
    while i < word.len() {
        let before = i.checked_sub(1).map(|i| word[i]);
        let after = word.get(i + 1).copied();
        let (first, last) = (before.is_none(), after.is_none());
        match word[i] {
            // ایران and اوج
            ALEF if first && word.len() > 2 && after == Some(YEH) => {
                out.vowel("i");
                i += 1;
            }
            ALEF if first && word.len() > 2 && after == Some('و') => {
                out.vowel("o");
                i += 1;
            }
            ALEF | ALEF_MADD => out.vowel("a"),
            // خواب
            'و' if before == Some('خ') && after == Some(ALEF) => {}
            'و' if first || is_long_vowel(before) || is_long_vowel(after) || before == Some(YEH) => out.consonant("v"),
            'و' | 'ۆ' => out.vowel("o"),
            YEH if first || is_long_vowel(before) || after == Some(ALEF) => out.consonant("y"),
            YEH => out.vowel("i"),
            // خانه, but not راه
            'ه' if last && out.run > 0 => out.vowel("e"),
            'ع' if last || is_long_vowel(after) || after == Some(YEH) => {}
            'ع' => out.vowel("a"),
            YEH_HAMZA | 'ێ' => out.vowel("e"),
            letter => {
                if let Some(text) = consonant(letter) {
                    out.consonant(text);
                }
            }
        }
        i += 1;
    }

    out.text
}

/// Returns a letter that is always written the same way.
fn consonant(letter: char) -> Option<&'static str> {
    Some(match letter {
        'ب' => "b",
        'پ' => "p",
        'ت' | 'ط' | 'ٹ' => "t",
        'ث' | 'س' | 'ص' => "s",
        'ج' => "j",
        'چ' => "ch",
        'ح' | 'ه' => "h",
        'خ' => "kh",
        'د' | 'ڈ' => "d",
        'ذ' | 'ز' | 'ض' | 'ظ' => "z",
        'ر' | 'ڕ' | 'ڑ' => "r",
        'ژ' => "zh",
        'ش' => "sh",
        'غ' | 'ق' => "gh",
        'ف' => "f",
        'ک' => "k",
        'گ' => "g",
        'ل' | 'ڵ' => "l",
        'م' => "m",
        'ن' | 'ں' => "n",
        'ڤ' => "v",
        _ => return None,
    })
}
