package slug_test

import (
	"encoding/json"
	"os"
	"strings"
	"testing"
	"unicode/utf8"

	slug "github.com/spirket/laravel-sluggable-fa"
)

func equal[T comparable](t *testing.T, got, want T) {
	t.Helper()
	if got != want {
		t.Errorf("got %v, want %v", got, want)
	}
}

// configure changes the settings for one test.
func configure(t *testing.T, cfg slug.Config) {
	t.Helper()
	if err := slug.Configure(cfg); err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() {
		if err := slug.Configure(slug.Config{}); err != nil {
			t.Fatal(err)
		}
	})
}

// The three packages read the same titles, so that they make the same slugs.
func TestReference(t *testing.T) {
	data, err := os.ReadFile("testdata/slugs.json")
	if err != nil {
		t.Fatal(err)
	}
	var titles []struct{ Text, Persian, Finglish string }
	if err := json.Unmarshal(data, &titles); err != nil {
		t.Fatal(err)
	}
	if len(titles) < 40 {
		t.Fatalf("only %d titles", len(titles))
	}
	for _, title := range titles {
		if got := slug.Make(title.Text); got != title.Persian {
			t.Errorf("Make(%q) = %q, want %q", title.Text, got, title.Persian)
		}
		if got := slug.Finglish(title.Text); got != title.Finglish {
			t.Errorf("Finglish(%q) = %q, want %q", title.Text, got, title.Finglish)
		}
	}
}

func TestTitlesThatLookTheSameHaveOneSlug(t *testing.T) {
	for _, titles := range [][]string{
		{"کتاب‌های تاریخی", "كتاب‌هاي تاريخي", "کتاب های تاریخی", "ﻛﺘﺎب‌های تاریخی", "کـتاب‌های تاریخی"},
		{"خانۀ ما", "خانهٔ ما", "خانه‌ی ما", "خانه ما"},
		{"سال ۱۴۰۵", "سال ١٤٠٥", "سال 1405"},
		{"شهر", "شَهر", "شهرِ"},
	} {
		for _, title := range titles {
			equal(t, slug.Make(title), slug.Make(titles[0]))
			equal(t, slug.Finglish(title), slug.Finglish(titles[0]))
		}
	}
}

// Letters that look different stay different.
func TestLettersStay(t *testing.T) {
	const alphabet = "آابپتثجچحخدذرزژسشصضطظعغفقکگلمنوهیئ"
	equal(t, slug.Make(alphabet), alphabet)
}

func TestSettings(t *testing.T) {
	configure(t, slug.Config{Separator: "_", PersianDigits: true, MaxLength: 12})
	equal(t, slug.Make("قیمت طلا در 1405"), "قیمت_طلا_در")
	equal(t, slug.Make("طلا 1405"), "طلا_۱۴۰۵")
	equal(t, slug.Finglish("طلا ۱۴۰۵"), "tala_1405")

	configure(t, slug.Config{Style: slug.Latin})
	equal(t, slug.Make("قیمت طلا"), "gheymat-tala")
}

func TestLongText(t *testing.T) {
	configure(t, slug.Config{MaxLength: 10})
	equal(t, slug.Make("کتاب تاریخ ایران"), "کتاب-تاریخ") // exactly 10
	equal(t, slug.Make("کتاب تاریخی ایران"), "کتاب")      // a word isn't cut
	equal(t, slug.Make("abcdefghijklmnop"), "abcdefghij") // unless it is the only one
}

func TestWords(t *testing.T) {
	configure(t, slug.Config{Words: map[string]string{"ديجي‌كالا": "DigiKala", "تهران مال": "Tehran Mall", "طلا": "gold"}})
	equal(t, slug.Finglish("خرید از دیجی کالا"), "kharid-az-digikala")
	equal(t, slug.Finglish("تهران مال"), "tehran-mall")
	equal(t, slug.Finglish("تهران طلا"), "tehran-gold")
}

func TestBadSettings(t *testing.T) {
	for _, cfg := range []slug.Config{
		{Style: "arabic"}, {Separator: "/"}, {MaxLength: 3}, {MaxLength: -1},
		{Words: map[string]string{"!": "x"}}, {Words: map[string]string{"طلا": ""}},
	} {
		if err := slug.Configure(cfg); err == nil || !strings.HasPrefix(err.Error(), "slug: ") {
			t.Errorf("Configure(%+v) returned %v", cfg, err)
		}
	}
	equal(t, slug.Make("طلا"), "طلا")
}

func TestSettingsUsing(t *testing.T) {
	configure(t, slug.Config{Separator: "_"})
	t.Cleanup(func() { slug.SettingsUsing(nil) })
	var saved slug.Config
	asked := 0
	slug.SettingsUsing(func(cfg *slug.Config) {
		asked++
		*cfg = saved
	})
	equal(t, slug.Make("قیمت طلا"), "قیمت_طلا")
	equal(t, asked, 1)

	// Each change applies to the next slug, and what is empty comes from the configuration.
	saved.Style = slug.Latin
	equal(t, slug.Make("قیمت طلا"), "gheymat_tala")
	saved = slug.Config{Separator: "-", MaxLength: 10, PersianDigits: true}
	equal(t, slug.Make("قیمت طلا 1405"), "قیمت-طلا")
	equal(t, slug.Make("طلا 1405"), "طلا-۱۴۰۵")
	saved.Words = map[string]string{"طلا": "gold"}
	equal(t, slug.Finglish("طلا"), "gold")
	saved.Words["طلا"] = "zar"
	equal(t, slug.Finglish("طلا"), "zar")

	// Settings that can't be used leave the configuration, and a later answer works again.
	for _, wrong := range []slug.Config{{Style: "arabic"}, {MaxLength: 3}, {Words: map[string]string{"!": "x"}}} {
		wrong.Separator = "-"
		saved = wrong
		equal(t, slug.Make("قیمت طلا"), "قیمت_طلا")
		equal(t, slug.Make("قیمت طلا"), "قیمت_طلا")
	}
	saved = slug.Config{Separator: "-"}
	equal(t, slug.Make("قیمت طلا"), "قیمت-طلا")
}

func FuzzMake(f *testing.F) {
	for _, text := range []string{"كتاب‌هاي تاريخي", "خانه‌ی", "ﻻ", "\u200c ی", "\xff", "İß", "ا\u0653ي\u0654"} {
		f.Add(text)
	}
	f.Fuzz(func(t *testing.T, text string) {
		for style, make := range map[string]func(string) string{"Make": slug.Make, "Finglish": slug.Finglish} {
			got := make(text)
			if again := make(got); again != got {
				t.Errorf("%s(%q) = %q, but its own slug is %q", style, text, got, again)
			}
			if !utf8.ValidString(got) || utf8.RuneCountInString(got) > 200 {
				t.Errorf("%s(%q) = %q", style, text, got)
			}
			if strings.HasPrefix(got, "-") || strings.HasSuffix(got, "-") || strings.Contains(got, "--") || strings.ContainsAny(got, " /?#%&\u200c") {
				t.Errorf("%s(%q) = %q", style, text, got)
			}
			if style == "Finglish" && strings.ContainsFunc(got, func(r rune) bool { return r >= 0x80 }) {
				t.Errorf("Finglish(%q) = %q", text, got)
			}
		}
	})
}

func BenchmarkMake(b *testing.B) {
	b.ReportAllocs()
	for b.Loop() {
		slug.Make("آموزش برنامه‌نویسی لاراول در ۱۴۰۵")
	}
}

func BenchmarkFinglish(b *testing.B) {
	b.ReportAllocs()
	for b.Loop() {
		slug.Finglish("آموزش برنامه‌نویسی لاراول در ۱۴۰۵")
	}
}
