# Laravel Sluggable FA: Persian slugs for PHP, Golang, and Rust

URL slugs from Persian (Farsi) text for [Laravel Go](https://github.com/laravel/go-framework), [Laravel Rust](https://github.com/laravel/rust-framework), and [Laravel for PHP](https://github.com/laravel/framework), versions 10 to 13. [راهنمای فارسی](README.fa.md)

| Title | Persian style | Finglish style |
| --- | --- | --- |
| <span dir="rtl">آموزش برنامه‌نویسی لاراول</span> | `آموزش-برنامه-نویسی-لاراول` | `amoozesh-barnamenevisi-laravel` |
| <span dir="rtl">قیمت طلا در ۱۴۰۵</span> | `قیمت-طلا-در-1405` | `gheymat-tala-dar-1405` |
| <span dir="rtl">خانۀ ما، شهرِ ما؟</span> | `خانه-ما-شهر-ما` | `khane-ma-shahr-ma` |

- **One slug for every keyboard.** Arabic <span dir="rtl">ي</span> and <span dir="rtl">ك</span>, half-spaces, vowel marks, and Persian or Arabic digits don't change a slug.
- **Persian letters or Finglish**, with a list of about 250 common words that you can add to.
- **Unique slugs**, with `-2`, `-3`, and so on, checked by the database's own rules.
- **Links stay the same** when a title changes, unless you ask for a new slug.
- **The same slugs in all three languages**, tested on the same titles.

## Install

| | |
| --- | --- |
| **Go** | `go get github.com/spirket/laravel-sluggable-fa` |
| **Rust** | `cargo add laravel-sluggable-fa` |
| **PHP** | `composer require spirket/laravel-sluggable-fa` |

In Go, add `slug.New()` to `laravel.Options.Packages`. In Rust, add `SluggableServiceProvider` to the application's providers. Laravel for PHP finds the package by itself.

## Models

Give the slug's column a unique index. Two requests that save the same title at the same moment can pick the same slug, and only the index stops the second one.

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

A slug that you set yourself is cleaned and made unique too. An empty one is made from the title. A title without any letter or digit isn't saved: the error is a 422 response.

### Options

| Go | Rust | PHP | |
| --- | --- | --- | --- |
| `From` | `from` | `from` | The columns that the slug is made of, in order |
| `To` | `new` | `to` | The slug's column. It is `slug` unless set, and Rust always names it |
| `Scope` | `scope` | `scope` | Slugs are unique among the rows with the same value in this column, such as `shop_id` |
| `OnUpdate` | `on_update` | `onUpdate` | Makes a new slug when the columns change. The old link then stops working |
| `Style` | `style` | `style` | Persian or Finglish, for this model |
| `Separator` | `separator` | `separator` | `-` or `_`, for this model |
| `MaxLength` | `max_length` | `maxLength` | The most characters, for this model |

An example of each option, with what the package saves:

| Option | Saved | Slug |
| --- | --- | --- |
| `From` with `name` and `brand` | گوشی گلکسی and سامسونگ | `گوشی-گلکسی-سامسونگ` |
| No option, the title قیمت طلا three times | | `قیمت-طلا`, `قیمت-طلا-2`, `قیمت-طلا-3` |
| `Scope` with `shop_id` | The same name in shop 1, in shop 1 again, and in shop 2 | `گوشی-گلکسی`, `گوشی-گلکسی-2`, `گوشی-گلکسی` |
| `OnUpdate` | The title changes from قیمت طلا to قیمت سکه | `قیمت-سکه` (without it: `قیمت-طلا`) |
| `Style` with Finglish | قیمت طلا | `gheymat-tala` |
| `Separator` with `_` | قیمت طلا twice | `قیمت_طلا`, `قیمت_طلا_2` |
| `MaxLength` with 20 | آموزش برنامه‌نویسی لاراول برای مبتدیان twice | `آموزش-برنامه-نویسی`, `آموزش-برنامه-نویسی-2` |

The [guide](https://spirket.github.io/laravel-sluggable-fa/models/#examples) has the code of each one in Go, Rust, and PHP.

## Find a model

A link that someone typed with an Arabic keyboard finds its page too.

| | |
| --- | --- |
| **Go** | `post, err := slug.Find[Post](ctx, text)` |
| **Rust** | `let post = Post::slugs().find(&text).await?;` |
| **PHP** | `$post = Post::findBySlug($text);` |

With a scope, limit the rows as well: `slug.Find` takes functions that change the query, `find_in` takes a query, and `findBySlug` takes one as its second argument.

## Text without a model

| | Settings' style | Finglish |
| --- | --- | --- |
| **Go** | `slug.Make(text)` | `slug.Finglish(text)` |
| **Rust** | `slug(&text)` | `finglish(&text)` |
| **PHP** | `Slug::make($text)` | `Slug::finglish($text)` |

## Settings

| Variable | Unless set | |
| --- | --- | --- |
| `SLUG_STYLE` | `persian` | `persian` or `finglish` |
| `SLUG_SEPARATOR` | `-` | `-` or `_` |
| `SLUG_MAX_LENGTH` | `200` | The most characters, with the number |

Two more are set in code, with `slug.New(func(cfg *slug.Config) { ... })` in Go, the `SluggableConfig` section in Rust, and `config/sluggable-fa.php` in PHP (`php artisan vendor:publish --tag=sluggable-fa-config`): Persian digits, and your own Finglish words.

For settings that an admin changes in a panel, use `slug.SettingsUsing` in Go, `settings_using` in Rust, or `Slug::settingsUsing` in PHP. A change applies without a restart. [How it works](https://spirket.github.io/laravel-sluggable-fa/settings/#panel)

### Finglish

Persian doesn't write its short vowels, so no program can spell every word correctly. Words in [words.json](words.json) are right, and the others are a guess: <span dir="rtl">راحت</span> becomes `raht`. Add the names that matter to you, such as brands. A key can have several words:

```go
slug.New(func(cfg *slug.Config) {
	cfg.Words = map[string]string{"دیجی‌کالا": "digikala", "راحت": "rahat"}
})
```

A new word changes only the slugs that are made after it.

## Good to know

- Browsers show Persian links with their letters, but some apps copy them as `%D8%B7...`, which is about six characters for each letter. Choose Finglish when links must stay short in messages.
- <span dir="rtl">ؤ</span> becomes <span dir="rtl">و</span>, and <span dir="rtl">أ</span> becomes <span dir="rtl">ا</span>, because people write both. <span dir="rtl">آ</span> and <span dir="rtl">ئ</span> stay.
- Letters of other alphabets stay in the Persian style. In Finglish they follow Laravel's own conversion, which can differ a little between the three languages.
- In PHP, deleted rows of a model with `SoftDeletes` keep their slugs.

## License

A [Spirket](https://spirket.github.io) package, made by [Morteza Negahi](https://github.com/m-negahi). [MIT](LICENSE).
