package slug

import (
	"cmp"
	"fmt"
	"sync/atomic"

	laravel "go.laravel.com"
	"go.laravel.com/config"
)

// Config is the package's settings, which every slug in the process shares. A
// model's [Options] can change some of them for the model.
type Config struct {
	// Style is the alphabet of the slugs. SLUG_STYLE sets it to persian or
	// finglish, and it is persian unless set.
	Style Style
	// Separator goes between the words. SLUG_SEPARATOR sets it, and it is "-"
	// unless set.
	Separator string
	// MaxLength is the most characters that a slug can have, with its number.
	// SLUG_MAX_LENGTH sets it, and it is 200 unless set.
	MaxLength int
	// PersianDigits writes ۱۴۰۵ in a Persian slug where 1405 is usual.
	PersianDigits bool
	// Words are Finglish spellings to add to the included ones, or to change:
	// {"دیجی‌کالا": "digikala"}.
	Words map[string]string

	spellings spellings
}

var current atomic.Pointer[Config]

func init() {
	if err := Configure(Config{}); err != nil {
		panic(err)
	}
}

func settings() *Config {
	return current.Load()
}

// Configure changes the settings of a program that doesn't install the package
// with [New]. An empty field keeps its default. Call it once, while the program
// starts.
func Configure(cfg Config) error {
	cfg.Style = cmp.Or(cfg.Style, Persian)
	cfg.Separator = cmp.Or(cfg.Separator, "-")
	cfg.MaxLength = cmp.Or(cfg.MaxLength, 200)

	if err := check(cfg.Style, cfg.Separator, cfg.MaxLength); err != nil {
		return err
	}
	spellings, err := newSpellings(cfg.Words)
	if err != nil {
		return err
	}
	cfg.spellings = spellings
	current.Store(&cfg)

	return nil
}

func check(style Style, separator string, maxLength int) error {
	if style != Persian && style != Latin {
		return fmt.Errorf("slug: the style is %q, but SLUG_STYLE can only be persian or finglish", style)
	}
	if separator != "-" && separator != "_" {
		return fmt.Errorf("slug: the separator is %q, but SLUG_SEPARATOR can only be - or _", separator)
	}
	if maxLength < 10 {
		return fmt.Errorf("slug: the maximum length is %d, but SLUG_MAX_LENGTH must be 10 or more", maxLength)
	}

	return nil
}

// Package installs the settings in a Laravel application. List [New] in
// laravel.Options.Packages.
type Package struct {
	configure []func(cfg *Config)
}

// New returns the package. Each configure function changes the settings that
// the package read from the environment.
func New(configure ...func(cfg *Config)) *Package {
	return &Package{configure: configure}
}

// Register implements [laravel.Package].
func (p *Package) Register(app *laravel.Registrar) error {
	cfg := fromEnv(app.Env())
	for _, change := range p.configure {
		change(&cfg)
	}

	return Configure(cfg)
}

func fromEnv(env *config.Env) Config {
	return Config{
		Style:     Style(env.String("SLUG_STYLE", string(Persian))),
		Separator: env.String("SLUG_SEPARATOR", "-"),
		MaxLength: env.Int("SLUG_MAX_LENGTH", 200),
	}
}
