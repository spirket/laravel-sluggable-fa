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

An application lists its packages in one file: `bootstrap/app.go` in Laravel Go, and `src/app.rs` in Laravel Rust. Laravel for PHP finds the package by itself.

```go
// bootstrap/app.go
package bootstrap

import (
	slug "github.com/spirket/laravel-sluggable-fa"
	laravel "go.laravel.com"
)

func Options() laravel.Options {
	return laravel.Options{
		Packages: []laravel.Package{slug.New()},
		// ...
	}
}
```

```rust
// src/app.rs
use laravel::Application;
use laravel::foundation::ApplicationBuilder;
use laravel_sluggable_fa::SluggableServiceProvider;

pub fn configure() -> ApplicationBuilder {
    Application::configure()
        .with_providers(|providers| {
            providers.add(SluggableServiceProvider);
        })
        // ...
}
```

```php
// Nothing to add. Laravel reads the package's own service provider,
// Negahi\Sluggable\SluggableServiceProvider, from its composer.json.
```

The settings of the next pages go into the same file in Go and Rust, and into `config/sluggable-fa.php` in PHP.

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
// models/post.go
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
// src/models/post.rs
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
// app/Models/Post.php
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

### The table {#table}

The slug is a text column with a unique index.

```go
schema.Create(ctx, "posts", func(table *schema.Blueprint) {
	table.ID()
	table.String("title")
	table.String("slug").Unique()
})
```

```rust
tx.schema()
    .create("posts", |table| {
        table.id();
        table.string("title");
        table.string("slug").unique();
    })
    .await?;
```

```php
Schema::create('posts', function (Blueprint $table) {
    $table->id();
    $table->string('title');
    $table->string('slug')->unique();
});
```

With a scope, the index has the scope's column too:

```go
table.Unique("shop_id", "slug")
```

```rust
table.unique(["shop_id", "slug"]);
```

```php
$table->unique(['shop_id', 'slug']);
```

The column can also be one that takes `NULL`: a `*string` in Go, an `Option<String>` in Rust, and a nullable column in PHP.

### What is saved {#saved}

- A second row with the same title gets `-2`, then `-3`, and so on.
- A slug that you set yourself is cleaned and made unique too. An empty one is made from the title.
- A title without any letter or digit isn't saved: the error is a 422 response.
- A link stays the same when the title changes, unless `OnUpdate` is on.

### A slug of your own {#own}

Give the slug a value when you want to choose it. The package cleans it as it does a title, and keeps it unique.

| You write | Saved slug |
| --- | --- |
| The slug <span dir="rtl">طلاي امروز!</span> | `طلای-امروز` |
| The same slug for another row | `طلای-امروز-2` |
| An empty slug, with the title <span dir="rtl">قیمت طلا</span> | `قیمت-طلا` |
| A title without a letter or a digit, such as <span dir="rtl">؟!</span> |  |

The last one isn't saved, and the error is a 422 response. In PHP it is a validation error on the `title` field, so a form shows it beside the title.

### Rows that are already there {#existing}

A row that was saved before the package has no slug. Add the column so that it takes `NULL`, then write an empty text to each row, and the package makes a slug from its columns. Write an empty text and not `NULL`: a write that changes nothing doesn't reach the package. The same call makes a new slug for a row whose title changed.

```go
model.Update(ctx, &post, db.Values{"slug": ""})
```

```rust
update!(post { slug: String::new() }).await?;
```

```php
$post->update(['slug' => '']);
```

In Rust, a column that takes `NULL` is an `Option<String>`, and the empty text is `Some(String::new())`.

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

With a scope, limit the rows as well, or a slug of another shop can be found:

```go
post, err := slug.Find[Post](ctx, text, func(query *model.Builder[Post]) *model.Builder[Post] {
	return query.WhereEq("shop_id", shop.ID)
})
```

```rust
let products = Product::query().filter(Product::shop_id.eq(shop.id));
let product = Product::slugs().find_in(products, &text).await?;
```

```php
$product = Product::findBySlug($text, Product::where('shop_id', $shop->id));
```

### When nothing is found {#none}

A text without any letter or digit finds nothing, and neither does a slug that no row has.

|  | Nothing found |
| --- | --- |
| **Go** | an error that is a `*db.NotFoundError`, as `model.Find` returns |
| **Rust** | `None` |
| **PHP** | `null` |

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

### More titles {#more}

These are from the tests that Go, Rust, and PHP share.

| Title | Persian style | Finglish style |
| --- | --- | --- |
| <span dir="rtl">خرید گوشی سامسونگ Galaxy S25</span> | `خرید-گوشی-سامسونگ-galaxy-s25` | `kharid-gooshi-samsung-galaxy-s25` |
| <span dir="rtl">۵۰٪ تخفیف ویژه!</span> | `50-تخفیف-ویژه` | `50-takhfif-vije` |
| <span dir="rtl">می‌روم به خانه</span> | `می-روم-به-خانه` | `mi-rom-be-khane` |
| <span dir="rtl">خانه‌ی ما</span> | `خانه-ما` | `khane-ma` |
| <span dir="rtl">مسئله و پاسخ مؤثر</span> | `مسئله-و-پاسخ-موثر` | `masale-va-pasokh-moaser` |
| <span dir="rtl">Café Straße</span> | `cafe-strasse` | `cafe-strasse` |

### Long titles {#length}

A slug has at most 200 characters unless the settings say otherwise. It is cut after a whole word, and never in the middle of one when a shorter cut is possible.

## Settings {#settings}

> Choose the style, the separator, and the length for the whole application.

### Environment {#environment}

| Variable | Unless set | |
| --- | --- | --- |
| `SLUG_STYLE` | `persian` | `persian` or `finglish` |
| `SLUG_SEPARATOR` | `-` | `-` or `_` |
| `SLUG_MAX_LENGTH` | `200` | The most characters, with the number |

### In code {#code}

Two more are set in code: Persian digits, and your own Finglish words. In PHP, this command makes the file: `php artisan vendor:publish --tag=sluggable-fa-config`.

```go
// bootstrap/app.go
Packages: []laravel.Package{
	slug.New(func(cfg *slug.Config) {
		cfg.PersianDigits = true
		cfg.Words = map[string]string{"دیجی‌کالا": "digikala", "راحت": "rahat"}
	}),
},
```

```rust
// src/app.rs
use laravel_sluggable_fa::SluggableConfig;

Application::configure()
    .with_providers(|providers| {
        providers.add(SluggableServiceProvider);
    })
    .with_config(|config, _env| {
        let slugs = config.section_mut::<SluggableConfig>();
        slugs.persian_digits = true;
        slugs.words.insert("دیجی‌کالا".into(), "digikala".into());
        slugs.words.insert("راحت".into(), "rahat".into());
    })
```

```php
// config/sluggable-fa.php
return [
    'persian_digits' => true,
    'words' => ['دیجی‌کالا' => 'digikala', 'راحت' => 'rahat'],
];
```

| Text | Without | With `PersianDigits` |
| --- | --- | --- |
| <span dir="rtl">قیمت طلا در 1405</span> | `قیمت-طلا-در-1405` | `قیمت-طلا-در-۱۴۰۵` |

A Finglish slug always has Latin digits.

### From a panel {#panel}

When an admin changes the settings in a panel, give the package a function that returns them. It is optional, and the settings above are the fallback:

```go
// What the panel saved. The application fills it when it starts, and after each change.
var saved atomic.Pointer[slug.Config]

slug.SettingsUsing(func(cfg *slug.Config) {
	if panel := saved.Load(); panel != nil {
		cfg.Style = panel.Style
		cfg.Words = panel.Words
	}
})
```

```rust
use std::collections::BTreeMap;
use std::sync::RwLock;
use laravel_sluggable_fa::settings_using;

/// What the panel saved. The application fills it when it starts, and after each change.
static SAVED: RwLock<Option<(String, BTreeMap<String, String>)>> = RwLock::new(None);

settings_using(|config| {
    if let Some((style, words)) = &*SAVED.read().unwrap() {
        config.style = style.clone();
        config.words = words.clone();
    }
});
```

```php
// app/Providers/AppServiceProvider.php, in boot(). Setting is your own model, whose value is an array with the keys of config/sluggable-fa.php:
// Setting::create(['name' => 'slugs', 'value' => ['style' => 'finglish', 'words' => ['راحت' => 'rahat']]]);
use App\Models\Setting;
use Negahi\Sluggable\Slug;

Slug::settingsUsing(fn () => Setting::firstWhere('name', 'slugs')?->value);
```

The package asks the function again and again, so a change applies without a restart of the server, Octane, or a queue worker:

- **PHP:** once in each request and each queue job, when a slug first needs the settings. The function can read the database, which costs one query. A change applies to the next request or job. A command of yours that never ends calls `app()->forgetScopedInstances()` in its loop.
- **Go and Rust:** for each slug that is made or found, so a change applies at once. The function reads what the application keeps in memory, as above, and can't make slugs itself.

Slugs that are already saved stay as they are.

A setting that is missing, `null`, an empty text, or a length of 0 comes from the fallback. An empty list of words is used as it is.

### A wrong setting {#wrong}

The application doesn't start with a setting that can't be used, and the error names it: a style other than `persian` and `finglish`, a separator other than `-` and `_`, or a length under 10. When [your function](#panel) returns such a setting, the error goes to the log, and the fallback replaces the whole answer.

### Outside a Laravel application {#outside}

A command line program or a script that doesn't install the package can set the same settings once, when it starts:

```go
err := slug.Configure(slug.Config{Style: slug.Latin, MaxLength: 80})
```

```rust
use laravel_sluggable_fa::{SluggableConfig, configure};

configure(SluggableConfig { style: "finglish".into(), max_length: 80, ..Default::default() })?;
```

## Finglish {#finglish}

> Finglish slugs are short in messages. Only the words in the list are sure to be right.

### How sure it is {#sure}

Persian doesn't write its short vowels, so no program can spell every word correctly. Words in [words.json](https://github.com/spirket/laravel-sluggable-fa/blob/main/words.json), about 250 common ones, are right. The others are a guess: <span dir="rtl">راحت</span> becomes `raht`.

### Your own words {#words}

Add the names that matter to you, such as brands. A key can have several words, and an Arabic keyboard's letters in a key are the same as the Persian ones.

```go
// bootstrap/app.go
slug.New(func(cfg *slug.Config) {
	cfg.PersianDigits = true
	cfg.Words = map[string]string{"دیجی‌کالا": "digikala", "راحت": "rahat"}
})
```

```rust
// src/app.rs
use laravel::Application;
use laravel_sluggable_fa::SluggableConfig;

Application::configure().with_config(|config, _env| {
    let slugs = config.section_mut::<SluggableConfig>();
    slugs.persian_digits = true;
    slugs.words.insert("دیجی‌کالا".into(), "digikala".into());
    slugs.words.insert("راحت".into(), "rahat".into());
});
```

```php
// config/sluggable-fa.php
return [
    'persian_digits' => true,
    'words' => ['دیجی‌کالا' => 'digikala', 'راحت' => 'rahat'],
];
```

| Text | Without the words | With them |
| --- | --- | --- |
| <span dir="rtl">خرید راحت از دیجی‌کالا</span> | `kharid-raht-az-diji-kala` | `kharid-rahat-az-digikala` |

A new word changes only the slugs that are made after it. A word or a spelling without any letter or digit is an error when the application starts.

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
