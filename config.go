package slug

import (
	"cmp"
	"fmt"
	"log/slog"
	"maps"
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

var (
	current atomic.Pointer[Config]
	// resolver is the function of [SettingsUsing], if any.
	resolver atomic.Pointer[func(cfg *Config)]
	// resolved is what the resolver's last answers became, the newest first. One
	// is used again only for an equal answer, to save reading its words again.
	// There are several, because the tenants of an application take turns.
	resolved atomic.Pointer[[]resolution]
)

// kept is the most answers in resolved.
const kept = 16

type resolution struct {
	base, asked, built *Config
}

func init() {
	if err := Configure(Config{}); err != nil {
		panic(err)
	}
}

// SettingsUsing asks the application for the settings, such as those that an
// admin changes in a panel:
//
//	slug.SettingsUsing(func(cfg *slug.Config) {
//		saved := panel.Load()
//		cfg.Style = saved.Style
//		cfg.Words = saved.Words
//	})
//
// cfg has the settings of [New] or [Configure]. They stay where change leaves a
// field alone, or sets it to "", 0, or nil. change is called for each slug
// that is made or found, and its answer is never kept, so a change applies at
// once. It can run in several goroutines at once, and it can't make slugs
// itself.
//
// Settings that can't be used, such as an unknown style, are written to the log,
// and those of [New] or [Configure] are used. SettingsUsing(nil) stops asking.
func SettingsUsing(change func(cfg *Config)) {
	if change == nil {
		resolver.Store(nil)
		return
	}
	resolver.Store(&change)
}

// settings returns the settings of now. An operation asks once, so that they
// can't change in the middle of it.
func settings() *Config {
	base, change := current.Load(), resolver.Load()
	if change == nil {
		return base
	}

	asked := base.clone()
	(*change)(asked)
	var last []resolution
	if known := resolved.Load(); known != nil {
		last = *known
	}
	for _, r := range last {
		if r.base == base && r.asked.equal(asked) {
			return cmp.Or(r.built, base)
		}
	}
	// The application can change its own map after this.
	next := resolution{base: base, asked: asked.clone()}
	built, err := asked.build(base)
	if err == nil {
		next.built = built
	} else {
		built = base
		slog.Error("The settings of slug.SettingsUsing can't be used, so the ones of the configuration are.", "error", err)
	}
	// Two goroutines can lose each other's answer here, which is only read again.
	answers := append([]resolution{next}, last[:min(len(last), kept-1)]...)
	resolved.Store(&answers)

	return built
}

func (c *Config) clone() *Config {
	copied := *c
	copied.Words = maps.Clone(c.Words)

	return &copied
}

func (c *Config) equal(other *Config) bool {
	return c.Style == other.Style && c.Separator == other.Separator && c.MaxLength == other.MaxLength &&
		c.PersianDigits == other.PersianDigits && maps.Equal(c.Words, other.Words)
}

// Configure changes the settings of a program that doesn't install the package
// with [New]. An empty field keeps its default. Call it once, while the program
// starts. [SettingsUsing] is for settings that change later.
func Configure(cfg Config) error {
	built, err := cfg.build(&Config{Style: Persian, Separator: "-", MaxLength: 200})
	if err != nil {
		return err
	}
	current.Store(built)

	return nil
}

// build checks the settings, and returns them ready to use. A field that is
// "", 0, or nil gets its value from base.
func (c *Config) build(base *Config) (*Config, error) {
	cfg := c.clone()
	cfg.Style = cmp.Or(cfg.Style, base.Style)
	cfg.Separator = cmp.Or(cfg.Separator, base.Separator)
	cfg.MaxLength = cmp.Or(cfg.MaxLength, base.MaxLength)
	if cfg.Words == nil {
		cfg.Words = base.Words
	}

	if err := check(cfg.Style, cfg.Separator, cfg.MaxLength); err != nil {
		return nil, err
	}
	spellings, err := newSpellings(cfg.Words)
	if err != nil {
		return nil, err
	}
	cfg.spellings = spellings

	return cfg, nil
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
