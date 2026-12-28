package slug_test

import (
	"context"
	"errors"
	"fmt"
	"os"
	"strings"
	"testing"

	laravel "go.laravel.com"
	"go.laravel.com/db"
	"go.laravel.com/db/mysql"
	"go.laravel.com/db/postgres"
	"go.laravel.com/db/sqlite"
	"go.laravel.com/laraveltest"
	"go.laravel.com/model"
	"go.laravel.com/schema"

	slug "github.com/spirket/laravel-sluggable-fa"
)

type Post struct {
	ID    int64  `json:"id"`
	Title string `json:"title"`
	Slug  string `json:"slug"`
}

func (Post) SlugOptions() slug.Options { return slug.Options{From: []string{"title"}} }

func (p *Post) Creating(ctx context.Context) error { return slug.Creating(ctx, p) }

func (p *Post) Updating(ctx context.Context, values db.Values) error {
	return slug.Updating(ctx, p, values)
}

type Product struct {
	ID     int64   `json:"id"`
	ShopID *int64  `json:"shop_id"`
	Name   string  `json:"name"`
	Brand  *string `json:"brand"`
	Link   *string `json:"link"`
}

func (Product) SlugOptions() slug.Options {
	return slug.Options{From: []string{"name", "brand"}, To: "link", Scope: []string{"shop_id"}, OnUpdate: true, Style: slug.Latin, MaxLength: 20}
}

func (p *Product) Creating(ctx context.Context) error { return slug.Creating(ctx, p) }

func (p *Product) Updating(ctx context.Context, values db.Values) error {
	return slug.Updating(ctx, p, values)
}

func eachDatabase(t *testing.T, test func(t *testing.T, ctx context.Context)) {
	t.Helper()
	for name, url := range map[string]string{
		"sqlite":   "sqlite://:memory:",
		"postgres": os.Getenv("SLUG_TEST_POSTGRES_URL"),
		"mysql":    os.Getenv("SLUG_TEST_MYSQL_URL"),
	} {
		t.Run(name, func(t *testing.T) {
			if url == "" {
				t.Skip("no database URL is set")
			}
			client := laraveltest.New(t, laravel.Options{
				Packages: []laravel.Package{slug.New()},
				Drivers:  []db.Driver{sqlite.Driver, postgres.Driver, mysql.Driver},
				Migrations: []db.Migration{{Name: "2026_01_01_000000_create_tables", Run: func(ctx context.Context) error {
					if err := schema.Create(ctx, "posts", func(table *schema.Blueprint) {
						table.ID()
						table.String("title")
						table.String("slug").Unique()
					}); err != nil {
						return err
					}
					return schema.Create(ctx, "products", func(table *schema.Blueprint) {
						table.ID()
						table.BigInteger("shop_id").Nullable()
						table.String("name")
						table.String("brand").Nullable()
						table.String("link").Nullable()
						table.Unique("shop_id", "link")
					})
				}}},
			}, laraveltest.RefreshDatabase, laraveltest.Env(map[string]string{"DATABASE_URL": url}))
			test(t, client.Context())
		})
	}
}

func must(t *testing.T, err error) {
	t.Helper()
	if err != nil {
		t.Fatal(err)
	}
}

func post(t *testing.T, ctx context.Context, title, link string) Post {
	t.Helper()
	p := Post{Title: title, Slug: link}
	must(t, model.Create(ctx, &p))
	return p
}

func TestCreate(t *testing.T) {
	eachDatabase(t, func(t *testing.T, ctx context.Context) {
		equal(t, post(t, ctx, "كتاب‌هاي تاريخي", "").Slug, "کتاب-های-تاریخی")
		equal(t, post(t, ctx, "کتاب‌های تاریخی", "").Slug, "کتاب-های-تاریخی-2")
		equal(t, post(t, ctx, "کتاب های تاریخی!", "").Slug, "کتاب-های-تاریخی-3")
		// A longer title isn't the same one.
		equal(t, post(t, ctx, "کتاب های", "").Slug, "کتاب-های")
		// The application's own slug is cleaned.
		equal(t, post(t, ctx, "طلا", "قيمت امروز/طلا").Slug, "قیمت-امروز-طلا")
		equal(t, post(t, ctx, "طلا", "قیمت-امروز-طلا").Slug, "قیمت-امروز-طلا-2")

		p := Post{Title: "؟!"}
		var empty *slug.EmptyError
		if err := model.Create(ctx, &p); !errors.As(err, &empty) || empty.StatusCode() != 422 {
			t.Errorf("a title without letters returned %v", err)
		}
	})
}

// The unique index takes the slugs that a collation compares as equal, so the
// package must see them as equal too.
func TestCollation(t *testing.T) {
	eachDatabase(t, func(t *testing.T, ctx context.Context) {
		for _, title := range []string{"آب", "اب", "مسئله", "مسیله", "آب", "اب"} {
			post(t, ctx, title, "")
		}
	})
}

func TestManyRowsWithOneTitle(t *testing.T) {
	eachDatabase(t, func(t *testing.T, ctx context.Context) {
		for i := 1; i <= 25; i++ {
			want := "طلا"
			if i > 1 {
				want = fmt.Sprintf("طلا-%d", i)
			}
			equal(t, post(t, ctx, "طلا", "").Slug, want)
		}
	})
}

// A number that belongs to another title isn't one of the package's.
func TestNumberInATitle(t *testing.T) {
	eachDatabase(t, func(t *testing.T, ctx context.Context) {
		for _, row := range [][2]string{
			{"iphone", "iphone"}, {"iphone 15", "iphone-15"}, {"iphone", "iphone-2"}, {"iphone", "iphone-3"},
			{"طلا", "طلا"}, {"طلا ۲", "طلا-2"}, {"طلا 999999999", "طلا-999999999"}, {"طلا", "طلا-3"}, {"طلا", "طلا-4"},
		} {
			equal(t, post(t, ctx, row[0], "").Slug, row[1])
		}
	})
}

func TestUpdate(t *testing.T) {
	eachDatabase(t, func(t *testing.T, ctx context.Context) {
		post(t, ctx, "نقره", "")
		p := post(t, ctx, "طلا", "")

		// A link stays when its title changes.
		p.Title = "نقره"
		must(t, model.Save(ctx, &p))
		equal(t, p.Slug, "طلا")
		must(t, model.Update(ctx, &p, db.Values{"title": "سکه"}))
		equal(t, p.Slug, "طلا")

		// The application changes it, with either function.
		must(t, model.Update(ctx, &p, db.Values{"slug": "نقره"}))
		equal(t, p.Slug, "نقره-2")
		p.Slug = "سكه بهار"
		must(t, model.Save(ctx, &p))
		equal(t, p.Slug, "سکه-بهار")
		must(t, model.Save(ctx, &p))
		equal(t, p.Slug, "سکه-بهار")

		// An empty slug is made from the title again.
		must(t, model.Update(ctx, &p, db.Values{"slug": ""}))
		equal(t, p.Slug, "سکه")
	})
}

// A long title is cut before its number.
func TestManyRowsWithOneLongTitle(t *testing.T) {
	eachDatabase(t, func(t *testing.T, ctx context.Context) {
		title := strings.Repeat("قیمت طلا و سکه ", 16)
		for i := 1; i <= 101; i++ {
			last := post(t, ctx, title, "")
			if n := len([]rune(last.Slug)); n > 200 || i > 1 && !strings.HasSuffix(last.Slug, fmt.Sprintf("-%d", i)) {
				t.Fatalf("row %d has the slug %q of %d characters", i, last.Slug, n)
			}
		}
	})
}

func TestOnUpdateAndScope(t *testing.T) {
	eachDatabase(t, func(t *testing.T, ctx context.Context) {
		one, two, brand := int64(1), int64(2), "Apple"
		create := func(shop *int64, name string, brand *string) Product {
			t.Helper()
			p := Product{ShopID: shop, Name: name, Brand: brand}
			must(t, model.Create(ctx, &p))
			return p
		}
		equal(t, *create(&one, "گوشی", &brand).Link, "gooshi-apple")
		equal(t, *create(&two, "گوشی", &brand).Link, "gooshi-apple")
		equal(t, *create(nil, "گوشی", &brand).Link, "gooshi-apple")
		equal(t, *create(nil, "گوشی", &brand).Link, "gooshi-apple-2")
		p := create(&one, "گوشی", &brand)
		equal(t, *p.Link, "gooshi-apple-2")

		// The number stays when nothing changes, and goes with the name.
		must(t, model.Save(ctx, &p))
		equal(t, *p.Link, "gooshi-apple-2")
		must(t, model.Update(ctx, &p, db.Values{"name": "ساعت"}))
		equal(t, *p.Link, "saat-apple")
		p.Brand = nil
		must(t, model.Save(ctx, &p))
		equal(t, *p.Link, "saat")

		// The number of a name isn't the package's, so it goes with the name.
		year := create(&one, "گزارش 1404", nil)
		must(t, model.Update(ctx, &year, db.Values{"name": "گزارش"}))
		equal(t, *year.Link, "gazarsh")
		year.Name = "گزارش 1405"
		must(t, model.Save(ctx, &year))
		equal(t, *year.Link, "gazarsh-1405")
		year.Name = "گزارش"
		must(t, model.Save(ctx, &year))
		equal(t, *year.Link, "gazarsh")

		// A slug by hand wins over the name in the same write.
		must(t, model.Update(ctx, &p, db.Values{"name": "کیف", "link": "هدیه تولد"}))
		if !strings.HasPrefix(*p.Link, "had") {
			t.Errorf("got %q", *p.Link)
		}

		// A long slug leaves room for its number.
		equal(t, *create(&one, "abcdefghijklmnopqrstuvwxyz", nil).Link, "abcdefghijklmnopqrst")
		equal(t, *create(&one, "abcdefghijklmnopqrstuvwxyz", nil).Link, "abcdefghijklmnopqr-2")
		p = create(&one, "abcdefghijklmnopqrstuvwxyz", nil)
		equal(t, *p.Link, "abcdefghijklmnopqr-3")
		create(&one, "abcdefghijklmnopqrstuvwxyz", nil)

		// Its number stays when the new name has the same slug.
		must(t, model.Update(ctx, &p, db.Values{"name": "abcdefghijklmnopqrstuvwxyz!"}))
		equal(t, *p.Link, "abcdefghijklmnopqr-3")
	})
}

func TestFind(t *testing.T) {
	eachDatabase(t, func(t *testing.T, ctx context.Context) {
		p := post(t, ctx, "کتاب‌های تاریخی", "")
		for _, text := range []string{"کتاب-های-تاریخی", "كتاب-هاي-تاريخي", "کتاب‌های-تاریخی"} {
			found, err := slug.Find[Post](ctx, text)
			must(t, err)
			equal(t, found.ID, p.ID)
		}
		for _, text := range []string{"طلا", "", "!"} {
			var missing *db.NotFoundError
			if _, err := slug.Find[Post](ctx, text); !errors.As(err, &missing) {
				t.Errorf("Find(%q) returned %v", text, err)
			}
		}
		_, err := slug.Find[Post](ctx, p.Slug, func(q *model.Builder[Post]) *model.Builder[Post] { return q.WhereEq("title", "طلا") })
		if err == nil {
			t.Error("the scope didn't limit the rows")
		}
	})
}

type noOptions struct{ ID int64 }

type wrongColumn struct {
	ID   int64
	Slug string
}

func (wrongColumn) SlugOptions() slug.Options { return slug.Options{From: []string{"title"}} }

func TestMistakesInAModel(t *testing.T) {
	if err := slug.Creating(t.Context(), &noOptions{}); err == nil || !strings.Contains(err.Error(), "noOptions needs a method") {
		t.Error(err)
	}
	if err := slug.Creating(t.Context(), &wrongColumn{}); err == nil || !strings.Contains(err.Error(), "wrongColumn has no title column") {
		t.Error(err)
	}
}

func TestSettingsUsingInModels(t *testing.T) {
	eachDatabase(t, func(t *testing.T, ctx context.Context) {
		t.Cleanup(func() { slug.SettingsUsing(nil) })
		asked, separators := 0, []string{"_", "-"}
		slug.SettingsUsing(func(cfg *slug.Config) {
			cfg.Separator = separators[asked%2]
			asked++
		})
		// The answer is another one each time, and one slug has only one of them.
		equal(t, post(t, ctx, "قیمت طلا", "").Slug, "قیمت_طلا")
		equal(t, post(t, ctx, "قیمت طلا", "").Slug, "قیمت-طلا")
		equal(t, post(t, ctx, "قیمت طلا", "").Slug, "قیمت_طلا_2")
		equal(t, asked, 3)
	})
}
