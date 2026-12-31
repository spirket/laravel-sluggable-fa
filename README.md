# Laravel Sluggable FA — Persian and Finglish URL slugs

[Packagist](https://packagist.org/packages/spirket/laravel-sluggable-fa) · [Documentation](https://spirket.github.io/laravel-sluggable-fa/) · [Releases](https://github.com/spirket/laravel-sluggable-fa/releases)

![laravel-sluggable-fa example](docs/images/overview.png)

Laravel Sluggable FA creates unique URL slugs for Laravel models from Persian titles. It normalizes Arabic and Persian letter variants and supports both Persian script and Finglish. It works with [Laravel Go](https://github.com/laravel/go-framework), [Laravel Rust](https://github.com/laravel/rust-framework), and [Laravel for PHP](https://github.com/laravel/framework), versions 10 to 13. [راهنمای فارسی](README.fa.md)

| Title | Persian style | Finglish style |
| --- | --- | --- |
| <span dir="rtl">آموزش برنامه‌نویسی لاراول</span> | `آموزش-برنامه-نویسی-لاراول` | `amoozesh-barnamenevisi-laravel` |
| <span dir="rtl">قیمت طلا در ۱۴۰۵</span> | `قیمت-طلا-در-1405` | `gheymat-tala-dar-1405` |
| <span dir="rtl">خانۀ ما، شهرِ ما؟</span> | `خانه-ما-شهر-ما` | `khane-ma-shahr-ma` |

- **One slug for every keyboard:** Arabic <span dir="rtl">ي</span> and <span dir="rtl">ك</span>, half-spaces, vowel marks, and Persian or Arabic digits don't change a slug.
- **Persian letters or Finglish:** the package has a list of about 250 common words, and you may add your own.
- **Unique slugs:** a duplicate slug gets `-2`, `-3`, and so on. The database decides whether two slugs are equal.
- **Stable links:** the slug doesn't change when the title changes, unless you ask for it.
- **Same results in three languages:** the tests of Go, Rust, and PHP use the same titles.

## Installation

Install the package in your application:

| | |
| --- | --- |
| **Go** | `go get github.com/spirket/laravel-sluggable-fa` |
| **Rust** | `cargo add laravel-sluggable-fa` |
| **PHP** | `composer require spirket/laravel-sluggable-fa` |

In Go, add `slug.New()` to `laravel.Options.Packages`. In Rust, add `SluggableServiceProvider` to the application's providers. In PHP, Laravel discovers the package, and nothing else is needed.

## Models

Tell the model which column the slug is made from. The package then makes the slug when you create the model.

> [!WARNING]
> Always add a unique index to the column of the slug. Two requests that save the same title at the same moment can get the same slug, and only the index stops the second one.

**Go**

```go
import slug "github.com/spirket/laravel-sluggable-fa"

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
```

**Rust**

```rust
use laravel::model::{Changes, Draft, Hooks, model};
use laravel_sluggable_fa::SlugOptions;

#[model(hooks)]
pub struct Post {
    pub id: i64,
    pub title: String,
    pub slug: String,
}

impl Post {
    pub fn slugs() -> SlugOptions<Self, String> {
        SlugOptions::new(Self::slug).from(Self::title)
    }
}

impl Hooks for Post {
    async fn creating(post: &mut Draft<Self>) -> laravel::Result<()> {
        Self::slugs().creating(post).await
    }

    async fn updating(&mut self, changes: &Changes<Self>) -> laravel::Result<()> {
        Self::slugs().updating(self, changes).await
    }
}
```

**PHP**

```php
use Illuminate\Database\Eloquent\Model;
use Negahi\Sluggable\HasSlug;
use Negahi\Sluggable\SlugOptions;

class Post extends Model
{
    use HasSlug;

    public function slugOptions(): SlugOptions
    {
        return new SlugOptions(from: 'title');
    }
}
```

- If you set the slug yourself, the package cleans it and makes it unique. If you leave it empty, the package makes it from the title.
- If the title has no letter or digit, the row isn't saved, and the error is a 422 response.

### Options

| Go | Rust | PHP | Description |
| --- | --- | --- | --- |
| `From` | `from` | `from` | The columns that the slug is made of, in order |
| `To` | `new` | `to` | The column of the slug. The default is `slug`, and in Rust you always name it |
| `Scope` | `scope` | `scope` | Slugs are unique among the rows that have the same value in this column, such as `shop_id` |
| `OnUpdate` | `on_update` | `onUpdate` | Makes a new slug when the columns change. The old link stops working |
| `Style` | `style` | `style` | Persian or Finglish, for this model |
| `Separator` | `separator` | `separator` | `-` or `_`, for this model |
| `MaxLength` | `max_length` | `maxLength` | The largest number of characters, for this model |

This table has an example of each option, with the slug that is saved:

| Option | Saved | Slug |
| --- | --- | --- |
| `From` with `name` and `brand` | گوشی گلکسی and سامسونگ | `گوشی-گلکسی-سامسونگ` |
| No option, the title قیمت طلا three times | | `قیمت-طلا`, `قیمت-طلا-2`, `قیمت-طلا-3` |
| `Scope` with `shop_id` | The same name in shop 1, in shop 1 again, and in shop 2 | `گوشی-گلکسی`, `گوشی-گلکسی-2`, `گوشی-گلکسی` |
| `OnUpdate` | The title changes from قیمت طلا to قیمت سکه | `قیمت-سکه` (without it: `قیمت-طلا`) |
| `Style` with Finglish | قیمت طلا | `gheymat-tala` |
| `Separator` with `_` | قیمت طلا twice | `قیمت_طلا`, `قیمت_طلا_2` |
| `MaxLength` with 20 | آموزش برنامه‌نویسی لاراول برای مبتدیان twice | `آموزش-برنامه-نویسی`, `آموزش-برنامه-نویسی-2` |

The [guide](https://spirket.github.io/laravel-sluggable-fa/models/#examples) has the code of each example in Go, Rust, and PHP.

If your models use another slug package, see [Migrating from other packages](https://spirket.github.io/laravel-sluggable-fa/migrate/).

## Finding a model

The package cleans the text in the same way as a title, so a link that someone typed with an Arabic keyboard also finds its page.

| | |
| --- | --- |
| **Go** | `post, err := slug.Find[Post](ctx, text)` |
| **Rust** | `let post = Post::slugs().find(&text).await?;` |
| **PHP** | `$post = Post::findBySlug($text);` |

If you use a scope, limit the query to it: `slug.Find` takes functions that change the query, `find_in` takes a query, and `findBySlug` takes one as its second argument.

## Slugs without a model

Make a slug from any text:

| | Configured style | Finglish |
| --- | --- | --- |
| **Go** | `slug.Make(text)` | `slug.Finglish(text)` |
| **Rust** | `slug(&text)` | `finglish(&text)` |
| **PHP** | `Slug::make($text)` | `Slug::finglish($text)` |

## Configuration

The package works without any configuration. To change a default, set its variable in `.env`:

| Variable | Default | Description |
| --- | --- | --- |
| `SLUG_STYLE` | `persian` | The style of the slug: `persian` or `finglish` |
| `SLUG_SEPARATOR` | `-` | The separator between words: `-` or `_` |
| `SLUG_MAX_LENGTH` | `200` | The largest number of characters, including the number at the end |

Two settings are only in code: Persian digits, and your own Finglish words. Set them with `slug.New(func(cfg *slug.Config) { ... })` in Go, the `SluggableConfig` section in Rust, and `config/sluggable-fa.php` in PHP (`php artisan vendor:publish --tag=sluggable-fa-config`).

To keep the settings in your database, so that an admin can change them without a restart, use `slug.SettingsUsing` in Go, `settings_using` in Rust, or `Slug::settingsUsing` in PHP. [More about settings](https://spirket.github.io/laravel-sluggable-fa/settings/#panel)

### Finglish

Persian text doesn't have the short vowels, so no program can spell every word correctly. The words in [words.json](words.json) are correct, and the spelling of any other word is a guess. For example, <span dir="rtl">راحت</span> becomes `raht`. Add the words that are important to you, such as the names of brands. A key may have several words:

```go
slug.New(func(cfg *slug.Config) {
	cfg.Words = map[string]string{"دیجی‌کالا": "digikala", "راحت": "rahat"}
})
```

A new word affects only the slugs that you make after you add it.

## Limitations

- Browsers show Persian links with their letters, but some apps copy them as `%D8%B7...`, with about six characters for each letter. If your links must stay short in messages, use Finglish.
- <span dir="rtl">ؤ</span> becomes <span dir="rtl">و</span>, and <span dir="rtl">أ</span> becomes <span dir="rtl">ا</span>, because people write both forms. <span dir="rtl">آ</span> and <span dir="rtl">ئ</span> don't change.
- In the Persian style, the letters of other alphabets don't change. In Finglish, Laravel's own function converts them, and its result can differ a little between the three languages.
- In PHP, if a model has `SoftDeletes`, its deleted rows keep their slugs.

## License

A [Spirket](https://spirket.github.io) package, made by [Morteza Negahi](https://github.com/m-negahi). [MIT](LICENSE).
