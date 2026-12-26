package slug

import "unicode"

// kind says what a character does to a slug.
type kind int

const (
	stays  kind = iota // is part of a word
	skips              // disappears, and the word goes on
	splits             // ends a word
)

const (
	alef     = 'ا'
	alefMadd = 'آ'
	yeh      = 'ی'
	yehHamza = 'ئ'
	madda    = '\u0653'
	hamza    = '\u0654'

	halfSpace = '\u200c'
)

// folds are the characters that are written as another one.
var folds = map[rune]rune{
	'ي': yeh, 'ى': yeh, 'ې': yeh, 'ے': yeh,
	'ك': 'ک', 'ڪ': 'ک',
	'ة': 'ه', 'ۀ': 'ه', 'ۂ': 'ه', 'ۃ': 'ه', 'ہ': 'ه', 'ھ': 'ه', 'ە': 'ه',
	'أ': alef, 'إ': alef, 'ٱ': alef,
	'ؤ': 'و',
}

// shapes are the runs of characters that old programs and PDF files write for
// one letter, depending on its place in the word.
var shapes = []struct {
	first, last, letter rune
}{
	{0xFB56, 0xFB59, 'پ'}, {0xFB7A, 0xFB7D, 'چ'}, {0xFB8A, 0xFB8B, 'ژ'}, {0xFB8E, 0xFB91, 'ک'},
	{0xFB92, 0xFB95, 'گ'}, {0xFBA4, 0xFBAD, 'ه'}, {0xFBFC, 0xFBFF, yeh}, {0xFE81, 0xFE82, alefMadd},
	{0xFE83, 0xFE84, alef}, {0xFE85, 0xFE86, 'و'}, {0xFE87, 0xFE88, alef}, {0xFE89, 0xFE8C, yehHamza},
	{0xFE8D, 0xFE8E, alef}, {0xFE8F, 0xFE92, 'ب'}, {0xFE93, 0xFE94, 'ه'}, {0xFE95, 0xFE98, 'ت'},
	{0xFE99, 0xFE9C, 'ث'}, {0xFE9D, 0xFEA0, 'ج'}, {0xFEA1, 0xFEA4, 'ح'}, {0xFEA5, 0xFEA8, 'خ'},
	{0xFEA9, 0xFEAA, 'د'}, {0xFEAB, 0xFEAC, 'ذ'}, {0xFEAD, 0xFEAE, 'ر'}, {0xFEAF, 0xFEB0, 'ز'},
	{0xFEB1, 0xFEB4, 'س'}, {0xFEB5, 0xFEB8, 'ش'}, {0xFEB9, 0xFEBC, 'ص'}, {0xFEBD, 0xFEC0, 'ض'},
	{0xFEC1, 0xFEC4, 'ط'}, {0xFEC5, 0xFEC8, 'ظ'}, {0xFEC9, 0xFECC, 'ع'}, {0xFECD, 0xFED0, 'غ'},
	{0xFED1, 0xFED4, 'ف'}, {0xFED5, 0xFED8, 'ق'}, {0xFED9, 0xFEDC, 'ک'}, {0xFEDD, 0xFEE0, 'ل'},
	{0xFEE1, 0xFEE4, 'م'}, {0xFEE5, 0xFEE8, 'ن'}, {0xFEE9, 0xFEEC, 'ه'}, {0xFEED, 0xFEEE, 'و'},
	{0xFEEF, 0xFEF4, yeh},
}

// fold returns the character that r is written as, and what it does. The
// ligature of ل and ا is the caller's, because it is two letters.
func fold(r rune) (rune, kind) {
	switch {
	case r < 0x80:
		switch {
		case r >= 'a' && r <= 'z' || r >= '0' && r <= '9':
			return r, stays
		case r >= 'A' && r <= 'Z':
			return r + 'a' - 'A', stays
		case r == '\'':
			return r, skips
		}
		return r, splits
	case r >= '۰' && r <= '۹':
		return r - '۰' + '0', stays
	case r >= '٠' && r <= '٩':
		return r - '٠' + '0', stays
	case ignored(r):
		return r, skips
	case r >= 0xFB50 && r <= 0xFEFC:
		for _, s := range shapes {
			if r >= s.first && r <= s.last {
				return s.letter, stays
			}
		}
	}
	if to, ok := folds[r]; ok {
		return to, stays
	}
	if unicode.IsLetter(r) || unicode.IsMark(r) || unicode.IsNumber(r) {
		return unicode.ToLower(r), stays
	}

	return r, splits
}

// ignored reports whether r is an accent, a vowel mark, a stretched line, a
// thousands separator, an apostrophe, or a character that isn't seen. The
// half-space isn't one of them: it splits words.
func ignored(r rune) bool {
	switch {
	case r >= 0x0300 && r <= 0x036F, // Latin accents
		r >= 0x0610 && r <= 0x061A, r >= 0x064B && r <= 0x065F, r == 0x0670, // Arabic vowel marks
		r >= 0x06D6 && r <= 0x06DC, r >= 0x06DF && r <= 0x06E8, r >= 0x06EA && r <= 0x06ED,
		r == 0x0640, r == 0x066C, // stretched line and thousands separator
		r == 0x2018, r == 0x2019, r == 0x02BC, // apostrophes
		r == 0x00AD, r == 0x061C, r >= 0x200D && r <= 0x200F, r >= 0x202A && r <= 0x202E,
		r >= 0x2060 && r <= 0x2069, r >= 0xFE00 && r <= 0xFE0F, r == 0xFEFF: // unseen
		return true
	}

	return false
}

func isLamAlef(r rune) bool {
	return r >= 0xFEF5 && r <= 0xFEFC
}

func isLatin(r rune) bool {
	return r >= 0xC0 && r <= 0x24F || r >= 0x1E00 && r <= 0x1EFF
}

func isArabic(r rune) bool {
	return r >= 0x0600 && r <= 0x06FF
}
