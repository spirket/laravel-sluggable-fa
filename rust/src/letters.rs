use unicode_normalization::char::is_combining_mark;

/// What a character does to a slug.
pub enum Kind {
    /// It is part of a word, written as this character.
    Stays(char),
    /// It disappears, and the word goes on.
    Skips,
    /// It ends a word.
    Splits,
}

pub const ALEF: char = 'ا';
pub const ALEF_MADD: char = 'آ';
pub const YEH: char = 'ی';
pub const YEH_HAMZA: char = 'ئ';
pub const MADDA: char = '\u{0653}';
pub const HAMZA: char = '\u{0654}';
pub const HALF_SPACE: char = '\u{200c}';

/// The runs of characters that old programs and PDF files write for one letter, depending on its
/// place in the word.
#[rustfmt::skip]
const SHAPES: &[(char, char, char)] = &[
    ('\u{FB56}', '\u{FB59}', 'پ'),
    ('\u{FB7A}', '\u{FB7D}', 'چ'),
    ('\u{FB8A}', '\u{FB8B}', 'ژ'),
    ('\u{FB8E}', '\u{FB91}', 'ک'),
    ('\u{FB92}', '\u{FB95}', 'گ'),
    ('\u{FBA4}', '\u{FBAD}', 'ه'),
    ('\u{FBFC}', '\u{FBFF}', YEH),
    ('\u{FE81}', '\u{FE82}', ALEF_MADD),
    ('\u{FE83}', '\u{FE84}', ALEF),
    ('\u{FE85}', '\u{FE86}', 'و'),
    ('\u{FE87}', '\u{FE88}', ALEF),
    ('\u{FE89}', '\u{FE8C}', YEH_HAMZA),
    ('\u{FE8D}', '\u{FE8E}', ALEF),
    ('\u{FE8F}', '\u{FE92}', 'ب'),
    ('\u{FE93}', '\u{FE94}', 'ه'),
    ('\u{FE95}', '\u{FE98}', 'ت'),
    ('\u{FE99}', '\u{FE9C}', 'ث'),
    ('\u{FE9D}', '\u{FEA0}', 'ج'),
    ('\u{FEA1}', '\u{FEA4}', 'ح'),
    ('\u{FEA5}', '\u{FEA8}', 'خ'),
    ('\u{FEA9}', '\u{FEAA}', 'د'),
    ('\u{FEAB}', '\u{FEAC}', 'ذ'),
    ('\u{FEAD}', '\u{FEAE}', 'ر'),
    ('\u{FEAF}', '\u{FEB0}', 'ز'),
    ('\u{FEB1}', '\u{FEB4}', 'س'),
    ('\u{FEB5}', '\u{FEB8}', 'ش'),
    ('\u{FEB9}', '\u{FEBC}', 'ص'),
    ('\u{FEBD}', '\u{FEC0}', 'ض'),
    ('\u{FEC1}', '\u{FEC4}', 'ط'),
    ('\u{FEC5}', '\u{FEC8}', 'ظ'),
    ('\u{FEC9}', '\u{FECC}', 'ع'),
    ('\u{FECD}', '\u{FED0}', 'غ'),
    ('\u{FED1}', '\u{FED4}', 'ف'),
    ('\u{FED5}', '\u{FED8}', 'ق'),
    ('\u{FED9}', '\u{FEDC}', 'ک'),
    ('\u{FEDD}', '\u{FEE0}', 'ل'),
    ('\u{FEE1}', '\u{FEE4}', 'م'),
    ('\u{FEE5}', '\u{FEE8}', 'ن'),
    ('\u{FEE9}', '\u{FEEC}', 'ه'),
    ('\u{FEED}', '\u{FEEE}', 'و'),
    ('\u{FEEF}', '\u{FEF4}', YEH),
];

/// Returns what a character does. The ligature of ل and ا is the caller's, because it is two letters.
pub fn fold(c: char) -> Kind {
    match c {
        'a'..='z' | '0'..='9' => Kind::Stays(c),
        'A'..='Z' => Kind::Stays(c.to_ascii_lowercase()),
        '\'' => Kind::Skips,
        '\0'..='\x7f' => Kind::Splits,
        '۰'..='۹' => digit(c, '۰'),
        '٠'..='٩' => digit(c, '٠'),
        _ if is_ignored(c) => Kind::Skips,
        'ي' | 'ى' | 'ې' | 'ے' => Kind::Stays(YEH),
        'ك' | 'ڪ' => Kind::Stays('ک'),
        'ة' | 'ۀ' | 'ۂ' | 'ۃ' | 'ہ' | 'ھ' | 'ە' => Kind::Stays('ه'),
        'أ' | 'إ' | 'ٱ' => Kind::Stays(ALEF),
        'ؤ' => Kind::Stays('و'),
        _ => {
            if let Some(shape) = SHAPES.iter().find(|(first, last, _)| (*first..=*last).contains(&c)) {
                Kind::Stays(shape.2)
            } else if c.is_alphanumeric() || is_combining_mark(c) {
                Kind::Stays(c)
            } else {
                Kind::Splits
            }
        }
    }
}

fn digit(c: char, zero: char) -> Kind {
    let value = c as u32 - zero as u32;

    Kind::Stays(char::from_digit(value, 10).unwrap_or(c))
}

/// Whether a character is an accent, a vowel mark, a stretched line, a thousands separator, an
/// apostrophe, or one that isn't seen. The half-space isn't one of them: it splits words.
fn is_ignored(c: char) -> bool {
    matches!(c,
        '\u{0300}'..='\u{036F}' // Latin accents
        | '\u{0610}'..='\u{061A}' | '\u{064B}'..='\u{065F}' | '\u{0670}' // Arabic vowel marks
        | '\u{06D6}'..='\u{06DC}' | '\u{06DF}'..='\u{06E8}' | '\u{06EA}'..='\u{06ED}'
        | '\u{0640}' | '\u{066C}' // stretched line and thousands separator
        | '\u{2018}' | '\u{2019}' | '\u{02BC}' // apostrophes
        | '\u{00AD}' | '\u{061C}' | '\u{200D}'..='\u{200F}' | '\u{202A}'..='\u{202E}' // unseen
        | '\u{2060}'..='\u{2069}' | '\u{FE00}'..='\u{FE0F}' | '\u{FEFF}')
}

/// Returns the letter after ل in a ligature of the two.
pub fn lam_alef(c: char) -> Option<char> {
    match c {
        '\u{FEF5}' | '\u{FEF6}' => Some(ALEF_MADD),
        '\u{FEF7}'..='\u{FEFC}' => Some(ALEF),
        _ => None,
    }
}

pub fn is_latin(c: char) -> bool {
    matches!(c, '\u{C0}'..='\u{24F}' | '\u{1E00}'..='\u{1EFF}')
}

pub fn is_arabic(c: char) -> bool {
    matches!(c, '\u{0600}'..='\u{06FF}')
}
