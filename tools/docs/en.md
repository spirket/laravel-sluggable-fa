## Install {#install}

> Add the package to an application in Laravel Go, Laravel Rust, or Laravel for PHP.

### Get the package {#get}

```sh go
go get github.com/spirket/laravel-sluggable-fa
```

```sh rust
cargo add laravel-sluggable-fa
```

```sh php
composer require spirket/laravel-sluggable-fa
```

### Register it {#register}

In Go, add `slug.New()` to `laravel.Options.Packages`. In Rust, add `SluggableServiceProvider` to the application's providers. Laravel for PHP finds the package by itself.

### What it works with {#works-with}

| | |
| --- | --- |
| **Laravel for PHP** | 10 to 13, with PHP 8.1 or newer |
| **Laravel Go** | 0.5 |
| **Laravel Rust** | 0.5 and 0.6 |
| **Databases** | SQLite, PostgreSQL, and MySQL |

## Models {#models}

> A model makes its own slug when it is saved, and keeps it unique.

### Give a model a slug {#slug}

Give the slug's column a unique index. Two requests that save the same title at the same moment can pick the same slug, and only the index stops the second one.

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

### What is saved {#saved}

- A second row with the same title gets `-2`, then `-3`, and so on.
- A slug that you set yourself is cleaned and made unique too. An empty one is made from the title.
- A title without any letter or digit isn't saved: the error is a 422 response.
- A link stays the same when the title changes, unless `OnUpdate` is on.

### Options {#options}

| Go | Rust | PHP | |
| --- | --- | --- | --- |
| `From` | `from` | `from` | The columns that the slug is made of, in order |
| `To` | `new` | `to` | The slug's column. It is `slug` unless set, and Rust always names it |
| `Scope` | `scope` | `scope` | Slugs are unique among the rows with the same value in this column, such as `shop_id` |
| `OnUpdate` | `on_update` | `onUpdate` | Makes a new slug when the columns change. The old link then stops working |
| `Style` | `style` | `style` | Persian or Finglish, for this model |
| `Separator` | `separator` | `separator` | `-` or `_`, for this model |
| `MaxLength` | `max_length` | `maxLength` | The most characters, for this model |

### Several columns {#columns}

Name the columns in order. Their texts are joined with a space, and the slug is made of the whole.

```go
func (Product) SlugOptions() slug.Options {
	return slug.Options{From: []string{"name", "brand"}}
}
```

```rust
SlugOptions::new(Self::slug).from(Self::name).from(Self::brand)
```

```php
return new SlugOptions(from: ['name', 'brand']);
```

| Saved | Slug |
| --- | --- |
| `name`: <span dir="rtl">گوشی گلکسی</span>, `brand`: <span dir="rtl">سامسونگ</span> | `گوشی-گلکسی-سامسونگ` |

### A slug that is taken {#taken}

The slug gets a number: `-2`, then `-3`, and so on. The database finds the highest number in one query, and the unique index stops two requests that arrive together.

| Saved | Slug |
| --- | --- |
| First row with the title <span dir="rtl">قیمت طلا</span> | `قیمت-طلا` |
| Second row with the same title | `قیمت-طلا-2` |
| Third row | `قیمت-طلا-3` |

### An example of each option {#examples}

Each example changes one option of the `Post` model above. The results are from the package.

**`To`.** The slug is saved in the `link` column.

```go
slug.Options{From: []string{"title"}, To: "link"}
```

```rust
SlugOptions::new(Self::link).from(Self::title)
```

```php
new SlugOptions(from: 'title', to: 'link')
```

**`Scope`.** Each shop has its own slugs, so two shops can have the same one.

```go
slug.Options{From: []string{"name"}, Scope: []string{"shop_id"}}
```

```rust
SlugOptions::new(Self::slug).from(Self::name).scope(Self::shop_id)
```

```php
new SlugOptions(from: 'name', scope: 'shop_id')
```

| Saved | Slug |
| --- | --- |
| Shop 1, <span dir="rtl">گوشی گلکسی</span> | `گوشی-گلکسی` |
| Shop 1, the same name again | `گوشی-گلکسی-2` |
| Shop 2, the same name | `گوشی-گلکسی` |

**`OnUpdate`.** The slug follows the title. The old link stops working, so keep a redirect if the page is public.

```go
slug.Options{From: []string{"title"}, OnUpdate: true}
```

```rust
SlugOptions::new(Self::slug).from(Self::title).on_update()
```

```php
new SlugOptions(from: 'title', onUpdate: true)
```

| Saved | Slug |
| --- | --- |
| Title changes from <span dir="rtl">قیمت طلا</span> to <span dir="rtl">قیمت سکه</span> | `قیمت-سکه` |
| The same change without the option | `قیمت-طلا` |

**`Style`.** This model's slugs are in Finglish, whatever the settings say.

```go
slug.Options{From: []string{"title"}, Style: slug.Latin}
```

```rust
SlugOptions::new(Self::slug).from(Self::title).style(Style::Finglish)
```

```php
new SlugOptions(from: 'title', style: Style::Finglish)
```

| Saved | Slug |
| --- | --- |
| <span dir="rtl">قیمت طلا</span> | `gheymat-tala` |

**`Separator`.** With `_`, the number of a taken slug follows `_` too.

```go
slug.Options{From: []string{"title"}, Separator: "_"}
```

```rust
SlugOptions::new(Self::slug).from(Self::title).separator("_")
```

```php
new SlugOptions(from: 'title', separator: '_')
```

| Saved | Slug |
| --- | --- |
| <span dir="rtl">قیمت طلا</span> | `قیمت_طلا` |
| The same title again | `قیمت_طلا_2` |

**`MaxLength`.** A slug is cut after a whole word, and the number of a taken slug fits inside the limit. The smallest limit is 10.

```go
slug.Options{From: []string{"title"}, MaxLength: 20}
```

```rust
SlugOptions::new(Self::slug).from(Self::title).max_length(20)
```

```php
new SlugOptions(from: 'title', maxLength: 20)
```

| Saved | Slug |
| --- | --- |
| <span dir="rtl">آموزش برنامه‌نویسی لاراول برای مبتدیان</span>, at most 20 | `آموزش-برنامه-نویسی` |
| The same title again | `آموزش-برنامه-نویسی-2` |

## Find a model {#find}

> A link that someone typed with an Arabic keyboard finds its page too.

### By its slug {#by-slug}

The text is cleaned in the same way as a title, so <span dir="rtl">كتاب-هاي-تاريخي</span> finds the row whose slug is <span dir="rtl">کتاب-های-تاریخی</span>.

```go
post, err := slug.Find[Post](ctx, text)
```

```rust
let post = Post::slugs().find(&text).await?;
```

```php
$post = Post::findBySlug($text);
```

### With a scope {#scope}

With a scope, limit the rows as well: `slug.Find` takes functions that change the query, `find_in` takes a query, and `findBySlug` takes one as its second argument.

## Text without a model {#text}

> Make a slug from any text, in the style of the settings or in Finglish.

### One call {#call}

```go
slug.Make("كتاب‌هاي تاريخي ۱۴۰۵")    // کتاب-های-تاریخی-1405
slug.Finglish("قیمت طلا در ۱۴۰۵") // gheymat-tala-dar-1405
```

```rust
slug("كتاب‌هاي تاريخي ۱۴۰۵")       // کتاب-های-تاریخی-1405
finglish("قیمت طلا در ۱۴۰۵")     // gheymat-tala-dar-1405
```

```php
Slug::make('كتاب‌هاي تاريخي ۱۴۰۵');    // کتاب-های-تاریخی-1405
Slug::finglish('قیمت طلا در ۱۴۰۵'); // gheymat-tala-dar-1405
```

### What a slug looks like {#examples}

| Title | Persian style | Finglish style |
| --- | --- | --- |
| <span dir="rtl">آموزش برنامه‌نویسی لاراول</span> | `آموزش-برنامه-نویسی-لاراول` | `amoozesh-barnamenevisi-laravel` |
| <span dir="rtl">قیمت طلا در ۱۴۰۵</span> | `قیمت-طلا-در-1405` | `gheymat-tala-dar-1405` |
| <span dir="rtl">خانۀ ما، شهرِ ما؟</span> | `خانه-ما-شهر-ما` | `khane-ma-shahr-ma` |

Arabic <span dir="rtl">ي</span> and <span dir="rtl">ك</span>, half-spaces, vowel marks, and Persian or Arabic digits don't change a slug.

## Settings {#settings}

> Choose the style, the separator, and the length for the whole application.

### Environment {#environment}

| Variable | Unless set | |
| --- | --- | --- |
| `SLUG_STYLE` | `persian` | `persian` or `finglish` |
| `SLUG_SEPARATOR` | `-` | `-` or `_` |
| `SLUG_MAX_LENGTH` | `200` | The most characters, with the number |

### In code {#code}

Two more are set in code: Persian digits, and your own Finglish words. In Go, use `slug.New(func(cfg *slug.Config) { ... })`. In Rust, use the `SluggableConfig` section. In PHP, use `config/sluggable-fa.php`, which this command publishes:

```sh
php artisan vendor:publish --tag=sluggable-fa-config
```

## Finglish {#finglish}

> Finglish slugs are short in messages. Only the words in the list are sure to be right.

### How sure it is {#sure}

Persian doesn't write its short vowels, so no program can spell every word correctly. Words in [words.json](https://github.com/spirket/laravel-sluggable-fa/blob/main/words.json), about 250 common ones, are right. The others are a guess: <span dir="rtl">راحت</span> becomes `raht`.

### Your own words {#words}

Add the names that matter to you, such as brands. A key can have several words:

```go
slug.New(func(cfg *slug.Config) {
	cfg.Words = map[string]string{"دیجی‌کالا": "digikala", "راحت": "rahat"}
})
```

A new word changes only the slugs that are made after it.

## Good to know {#limits}

> The limits of the package, and the choices behind them.

### Persian links in other apps {#links}

Browsers show Persian links with their letters, but some apps copy them as `%D8%B7...`, which is about six characters for each letter. Choose Finglish when links must stay short in messages.

### Letters {#letters}

- <span dir="rtl">ؤ</span> becomes <span dir="rtl">و</span>, and <span dir="rtl">أ</span> becomes <span dir="rtl">ا</span>, because people write both. <span dir="rtl">آ</span> and <span dir="rtl">ئ</span> stay.
- Letters of other alphabets stay in the Persian style. In Finglish they follow Laravel's own conversion, which can differ a little between the three languages.

### Deleted rows {#deleted}

In PHP, deleted rows of a model with `SoftDeletes` keep their slugs.

### The same in three languages {#same}

Go, Rust, and PHP make the same slugs, and they are tested on the same titles. The database decides whether two slugs are equal, never the code, because collations differ.
