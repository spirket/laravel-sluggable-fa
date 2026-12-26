package slug

import (
	_ "embed"
	"encoding/json"
	"fmt"
	"strings"

	"go.laravel.com/str"
)

//go:embed words.json
var wordList []byte

// spellings are the words that are written in Latin letters in a set way. A key
// is one word or a few, with a space between them.
type spellings struct {
	latin   map[string]string
	longest int // words in the longest key
}

var included = func() map[string]string {
	var words map[string]string
	if err := json.Unmarshal(wordList, &words); err != nil {
		panic(err)
	}
	return words
}()

// newSpellings returns the included words with the changes of an application.
func newSpellings(changes map[string]string) (spellings, error) {
	s := spellings{latin: make(map[string]string, len(included)+len(changes))}
	add := func(words map[string]string) error {
		for word, latin := range words {
			key, value := split(word), split(latin)
			if len(key) == 0 || len(value) == 0 {
				return fmt.Errorf("slug: the word %q can't be written as %q: both need a letter or a digit", word, latin)
			}
			s.latin[strings.Join(key, " ")] = strings.Join(value, " ")
			s.longest = max(s.longest, len(key))
		}
		return nil
	}
	if err := add(included); err != nil {
		return s, err
	}

	return s, add(changes)
}

// latin writes words in Latin letters.
func (c *Config) latin(words []string) []string {
	out := make([]string, 0, len(words))
next:
	for i := 0; i < len(words); {
		for n := min(c.spellings.longest, len(words)-i); n > 0; n-- {
			if text, ok := c.spellings.latin[strings.Join(words[i:i+n], " ")]; ok {
				out = append(out, strings.Fields(text)...)
				i += n
				continue next
			}
		}
		if word := c.latinWord(words[i]); word != "" {
			out = append(out, word)
		}
		i++
	}

	return out
}

// latinWord writes a word that isn't in the list, which can have digits and
// Latin letters next to the Persian ones.
func (c *Config) latinWord(word string) string {
	var out strings.Builder
	runes := []rune(word)
	for i := 0; i < len(runes); {
		end := i
		for end < len(runes) && isArabic(runes[end]) == isArabic(runes[i]) {
			end++
		}
		switch part := string(runes[i:end]); {
		case !isArabic(runes[i]):
			out.WriteString(strings.ToLower(str.ASCII(part)))
		case c.spellings.latin[part] != "" && !strings.Contains(c.spellings.latin[part], " "):
			out.WriteString(c.spellings.latin[part])
		default:
			out.WriteString(romanize(runes[i:end]))
		}
		i = end
	}

	return strings.Join(split(out.String()), "")
}

// consonants are the letters that are always written the same way.
var consonants = map[rune]string{
	'ب': "b", 'پ': "p", 'ت': "t", 'ث': "s", 'ج': "j", 'چ': "ch", 'ح': "h", 'خ': "kh", 'د': "d", 'ذ': "z",
	'ر': "r", 'ز': "z", 'ژ': "zh", 'س': "s", 'ش': "sh", 'ص': "s", 'ض': "z", 'ط': "t", 'ظ': "z", 'غ': "gh",
	'ف': "f", 'ق': "gh", 'ک': "k", 'گ': "g", 'ل': "l", 'م': "m", 'ن': "n", 'ه': "h",
	'ڤ': "v", 'ڕ': "r", 'ڵ': "l", 'ٹ': "t", 'ڈ': "d", 'ڑ': "r", 'ں': "n", // Kurdish and Urdu
}

// romanize writes a Persian word in Latin letters. Persian leaves its short
// vowels out, so this guesses them: it puts an "a" where three consonants would
// meet, or two at the start. The word list has the words that this gets wrong.
func romanize(word []rune) string {
	var out strings.Builder
	run, start := 0, true // consonants since the last vowel, and whether there was no vowel yet
	vowel := func(text string) {
		out.WriteString(text)
		run, start = 0, false
	}
	consonant := func(text string) {
		if run == 2 || run == 1 && start {
			vowel("a")
		}
		out.WriteString(text)
		run++
	}
	at := func(i int) rune {
		if i < 0 || i >= len(word) {
			return 0
		}
		return word[i]
	}

	for i := 0; i < len(word); i++ {
		r, before, after := word[i], at(i-1), at(i+1)
		first, last := i == 0, i == len(word)-1
		switch r {
		case alef:
			switch {
			case first && after == yeh && len(word) > 2: // ایران
				vowel("i")
				i++
			case first && after == 'و' && len(word) > 2: // اوج
				vowel("o")
				i++
			default:
				vowel("a")
			}
		case alefMadd:
			vowel("a")
		case 'و':
			switch {
			case before == 'خ' && after == alef: // خواب
			case first || isLongVowel(before) || isLongVowel(after) || before == yeh:
				consonant("v")
			default:
				vowel("o")
			}
		case yeh:
			switch {
			case first || isLongVowel(before) || after == alef:
				consonant("y")
			default:
				vowel("i")
			}
		case 'ه':
			if last && run > 0 { // خانه, but not راه
				vowel("e")
			} else {
				consonant("h")
			}
		case 'ع':
			if !last && !isLongVowel(after) && after != yeh {
				vowel("a")
			}
		case yehHamza, 'ێ':
			vowel("e")
		case 'ۆ':
			vowel("o")
		case 'ء':
		default:
			if text, ok := consonants[r]; ok {
				consonant(text)
			}
		}
	}

	return out.String()
}

func isLongVowel(r rune) bool {
	return r == alef || r == alefMadd || r == 'و'
}
