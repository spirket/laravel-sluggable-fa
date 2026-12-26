package slug

import (
	"strings"

	"go.laravel.com/str"
)

// Style is the alphabet that a slug is written in.
type Style string

const (
	// Persian keeps the Persian letters: قیمت-طلا.
	Persian Style = "persian"
	// Latin writes the Persian words in Latin letters: gheymat-tala.
	Latin Style = "finglish"
)

// Make returns the slug of text in the style and with the separator and
// maximum length of the settings. It is empty when text has no letters or
// digits.
func Make(text string) string {
	cfg := settings()

	return cfg.make(text, cfg.Style, cfg.Separator, cfg.MaxLength)
}

// Finglish is [Make] in Latin letters, whatever the settings say.
func Finglish(text string) string {
	cfg := settings()

	return cfg.make(text, Latin, cfg.Separator, cfg.MaxLength)
}

func (c *Config) make(text string, style Style, separator string, maxLength int) string {
	words := split(text)
	if style == Latin {
		words = c.latin(words)
	} else if c.PersianDigits {
		for i, word := range words {
			words[i] = strings.Map(func(r rune) rune {
				if r >= '0' && r <= '9' {
					return r - '0' + '۰'
				}
				return r
			}, word)
		}
	}

	return shorten(strings.Join(words, separator), separator, maxLength)
}

// split returns the words of text in lower case, with one character for each
// letter that has several.
func split(text string) []string {
	var words []string
	word := make([]rune, 0, 32)
	joined := false // whether a half-space is before the word
	end := func() {
		// The ی of خانه‌ی ما is only a sound between two words, which خانۀ ما
		// and خانه ما write in other ways.
		if joined && string(word) == "ی" && strings.HasSuffix(words[len(words)-1], "ه") {
			word = word[:0]
		}
		if len(word) > 0 {
			words = append(words, string(word))
			word = word[:0]
		}
	}

	for _, r := range text {
		if isLamAlef(r) {
			second := alef
			if r <= 0xFEF6 {
				second = alefMadd
			}
			word = append(word, 'ل', second)
			continue
		}
		folded, kind := fold(r)
		switch kind {
		case splits:
			joins := r == halfSpace && len(word) > 0
			end()
			joined = joins
		case skips:
			// An آ or ئ can arrive as two characters.
			if n := len(word) - 1; n >= 0 {
				if r == madda && word[n] == alef {
					word[n] = alefMadd
				} else if r == hamza && word[n] == yeh {
					word[n] = yehHamza
				}
			}
		case stays:
			if isLatin(folded) {
				word = append(word, []rune(strings.ToLower(str.ASCII(string(folded))))...)
			} else {
				word = append(word, folded)
			}
		}
	}
	end()

	return words
}

// shorten cuts text to at most length characters, after a whole word where it
// can. A length of 0 is no limit.
func shorten(text, separator string, length int) string {
	runes := []rune(text)
	if length <= 0 || len(runes) <= length {
		return text
	}
	short := string(runes[:length])
	if strings.HasPrefix(string(runes[length:]), separator) {
		return short
	}
	if i := strings.LastIndex(short, separator); i > 0 {
		return short[:i]
	}

	return short
}
