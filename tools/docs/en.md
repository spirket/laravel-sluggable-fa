## Installation {#install}

> Add the package to an application in Laravel for PHP, Laravel Go, or Laravel Rust.

### Installing the package {#get}

Install the package in your application:

```sh go
go get github.com/spirket/laravel-sluggable-fa
```

```sh rust
cargo add laravel-sluggable-fa
```

```sh php
composer require spirket/laravel-sluggable-fa
```

### Registering the package {#register}

In Go and Rust, add the package to the list of your application, in `bootstrap/app.go` or `src/app.rs`. In PHP, Laravel discovers the package, and nothing else is needed:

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

The package works without any [configuration](../settings/).

### Requirements {#works-with}

| | Supported versions |
| --- | --- |
| **Laravel for PHP** | 10 to 13, with PHP 8.1 or newer |
| **Laravel Go** | 0.5 |
| **Laravel Rust** | 0.5 to 0.7 |
| **Databases** | SQLite, PostgreSQL, and MySQL |

## Models {#models}

> Give a model a unique slug that is made from its title when the model is saved.

### Adding a slug to a model {#slug}

Tell the model which column the slug is made from. The package then makes the slug when you create the model:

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

### Preparing the table {#table}

The slug is a text column with a unique index:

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

> [!WARNING]
> Always add the unique index. Two requests that save the same title at the same moment can get the same slug, and only the index stops the second one.

If you use a [scope](#options), include its column in the index:

```go
table.Unique("shop_id", "slug")
```

```rust
table.unique(["shop_id", "slug"]);
```

```php
$table->unique(['shop_id', 'slug']);
```

The column may be nullable. Its type is then `*string` in Go and `Option<String>` in Rust.

### Saving a slug {#saved}

- A second row with the same title gets `-2` at the end of its slug, the next one gets `-3`, and so on.
- If you set the slug yourself, the package cleans it and makes it unique. If you leave it empty, the package makes it from the title.
- If the title has no letter or digit, the row isn't saved, and the error is a 422 response.
- When the title changes, the slug stays the same, unless you use `OnUpdate`.

### Setting your own slug {#own}

To choose the slug yourself, give it a value. The package cleans it in the same way as a title, and keeps it unique:

| You write | Saved slug |
| --- | --- |
| The slug <span dir="rtl">طلاي امروز!</span> | `طلای-امروز` |
| The same slug for another row | `طلای-امروز-2` |
| An empty slug, with the title <span dir="rtl">قیمت طلا</span> | `قیمت-طلا` |
| A title without a letter or a digit, such as <span dir="rtl">؟!</span> |  |

The last row isn't saved, and the error is a 422 response. In PHP, it is a validation error on the `title` field, so a form shows it beside the title.

### Adding slugs to existing rows {#existing}

Rows that you saved before you installed the package have no slug. First add a nullable column. Then set the slug of each row to an empty string, and the package makes a slug from its columns:

```go
model.Update(ctx, &post, db.Values{"slug": ""})
```

```rust
update!(post { slug: String::new() }).await?;
```

```php
$post->update(['slug' => '']);
```

- Use an empty string and not `NULL`. If the column is already `NULL`, writing `NULL` changes nothing, and the package isn't called.
- The same call makes a new slug for a row whose title changed.
- In Rust, a nullable column is an `Option<String>`, and the empty string is `Some(String::new())`.

### Available options {#options}

Set these options in the slug options of the model:

| Go | Rust | PHP | Description |
| --- | --- | --- | --- |
| `From` | `from` | `from` | The columns that the slug is made of, in order |
| `To` | `new` | `to` | The column of the slug. The default is `slug`, and in Rust you always name it |
| `Scope` | `scope` | `scope` | Slugs are unique among the rows that have the same value in this column, such as `shop_id` |
| `OnUpdate` | `on_update` | `onUpdate` | Makes a new slug when the columns change. The old link stops working |
| `Style` | `style` | `style` | Persian or Finglish, for this model |
| `Separator` | `separator` | `separator` | `-` or `_`, for this model |
| `MaxLength` | `max_length` | `maxLength` | The largest number of characters, for this model |

### Using several columns {#columns}

Name the columns in order. The package joins their texts with a space and makes the slug from the result:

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

### Duplicate slugs {#taken}

If another row already has the slug, the package adds a number to the end: `-2`, then `-3`, and so on:

| Saved | Slug |
| --- | --- |
| First row with the title <span dir="rtl">قیمت طلا</span> | `قیمت-طلا` |
| Second row with the same title | `قیمت-طلا-2` |
| Third row | `قیمت-طلا-3` |

The unique index answers every query, so a repeated title stays fast in a table with millions of rows. The first repeat needs two queries, and 100,000 rows with the same title need about 35. A title such as `iphone 15` doesn't change the numbers of `iphone`. If you delete a row, a later row can get its number.

### Saving the same title at the same moment {#race}

If two requests save the same title at the same moment, both can choose the same number. The unique index then stops the second one with an error. To save it too, try again with a new model, and the package chooses the next number:

```go
func createPost(ctx context.Context, title string) (Post, error) {
	for attempt := 1; ; attempt++ {
		post := Post{Title: title}
		err := model.Create(ctx, &post)
		if !db.IsUniqueViolation(err) || attempt == 5 {
			return post, err
		}
		if err := task.Sleep(ctx, rand.N(100*time.Millisecond)); err != nil {
			return post, err
		}
	}
}
```

```rust
use laravel::db::is_unique_violation;

async fn create_post(title: &str) -> laravel::Result<Post> {
    for _ in 1..5 {
        match create!(Post { title: title.to_owned() }).await {
            Err(error) if is_unique_violation(&error) => continue,
            result => return result,
        }
    }

    create!(Post { title: title.to_owned() }).await
}
```

```php
use Illuminate\Database\UniqueConstraintViolationException;

$post = retry(
    5,
    fn () => Post::create(['title' => $title]),
    fn () => random_int(10, 100), // milliseconds
    fn ($error) => $error instanceof UniqueConstraintViolationException,
);
```

> [!IMPORTANT]
> Don't try again inside a transaction that is already open. PostgreSQL stops the whole transaction after an error, and MySQL may not see the other row in it. Put the transaction inside the part that runs again.

### Examples of the options {#examples}

Each example changes one option of the `Post` model above.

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

**`Scope`.** Each shop has its own slugs, so two shops can have the same slug.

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

**`OnUpdate`.** The slug follows the title. The old link stops working, so add a redirect if the page is public.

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

**`Style`.** The slugs of this model are in Finglish, whatever the configuration is.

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

**`Separator`.** With `_`, the number of a duplicate slug also comes after `_`.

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

**`MaxLength`.** The package cuts the slug after a whole word, and the number of a duplicate slug fits inside the limit. The smallest limit is 10.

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

## Finding a model {#find}

> Find the page of a link, even if someone typed the link with an Arabic keyboard.

### Finding by slug {#by-slug}

The package cleans the text in the same way as a title. For example, <span dir="rtl">كتاب-هاي-تاريخي</span> finds the row whose slug is <span dir="rtl">کتاب-های-تاریخی</span>:

```go
post, err := slug.Find[Post](ctx, text)
```

```rust
let post = Post::slugs().find(&text).await?;
```

```php
$post = Post::findBySlug($text);
```

### Finding in a scope {#scope}

If you use a scope, limit the query to it. Otherwise, you can get a row of another shop:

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

If no row has the slug, or if the text has no letter or digit, you get this result:

| Language | Result |
| --- | --- |
| **Go** | An error of type `*db.NotFoundError`, as from `model.Find` |
| **Rust** | `None` |
| **PHP** | `null` |

## Slugs without a model {#text}

> Make a slug from any text, in the style of your configuration or in Finglish.

### Making a slug {#call}

One function makes a slug in the style of your [configuration](../settings/), and another one makes it in Finglish:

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

### Examples {#examples}

These slugs are from the package:

| Title | Persian style | Finglish style |
| --- | --- | --- |
| <span dir="rtl">آموزش برنامه‌نویسی لاراول</span> | `آموزش-برنامه-نویسی-لاراول` | `amoozesh-barnamenevisi-laravel` |
| <span dir="rtl">قیمت طلا در ۱۴۰۵</span> | `قیمت-طلا-در-1405` | `gheymat-tala-dar-1405` |
| <span dir="rtl">خانۀ ما، شهرِ ما؟</span> | `خانه-ما-شهر-ما` | `khane-ma-shahr-ma` |

Arabic <span dir="rtl">ي</span> and <span dir="rtl">ك</span>, half-spaces, vowel marks, and Persian or Arabic digits don't change a slug.

### More examples {#more}

These titles are from the tests that Go, Rust, and PHP share:

| Title | Persian style | Finglish style |
| --- | --- | --- |
| <span dir="rtl">خرید گوشی سامسونگ Galaxy S25</span> | `خرید-گوشی-سامسونگ-galaxy-s25` | `kharid-gooshi-samsung-galaxy-s25` |
| <span dir="rtl">۵۰٪ تخفیف ویژه!</span> | `50-تخفیف-ویژه` | `50-takhfif-vije` |
| <span dir="rtl">می‌روم به خانه</span> | `می-روم-به-خانه` | `mi-rom-be-khane` |
| <span dir="rtl">خانه‌ی ما</span> | `خانه-ما` | `khane-ma` |
| <span dir="rtl">مسئله و پاسخ مؤثر</span> | `مسئله-و-پاسخ-موثر` | `masale-va-pasokh-moaser` |
| <span dir="rtl">Café Straße</span> | `cafe-strasse` | `cafe-strasse` |

### Long titles {#length}

A slug has at most 200 characters, unless you change [`SLUG_MAX_LENGTH`](../settings/#environment). The package cuts a longer slug after a whole word. It cuts in the middle of a word only if the first word is longer than the limit.

## Configuration {#settings}

> Choose the style, the separator, and the length of slugs for the whole application.

### Environment variables {#environment}

The package works without any configuration. To change a default, set its variable in `.env`:

| Variable | Default | Description |
| --- | --- | --- |
| `SLUG_STYLE` | `persian` | The style of the slug: `persian` or `finglish` |
| `SLUG_SEPARATOR` | `-` | The separator between words: `-` or `_` |
| `SLUG_MAX_LENGTH` | `200` | The largest number of characters, including the number at the end |

### Configuration in code {#code}

Two settings are only in code: Persian digits, and your own Finglish words. In PHP, first publish the configuration file with `php artisan vendor:publish --tag=sluggable-fa-config`:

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

### Settings from your database {#panel}

To let an admin change the settings in a panel, give the package a function that returns them. The settings above are then the fallback:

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

A change applies without a restart of the server, Octane, or a queue worker:

- **PHP:** the package calls the function once in each request and each queue job, when a slug first needs the settings. The function may read the database, which costs one query. A change applies to the next request or job. In a command that never ends, call `app()->forgetScopedInstances()` in the loop.
- **Go and Rust:** the package calls the function for each slug that it makes or finds, so a change applies at once. The function must read the settings from memory, as in the example, and must not make slugs.

A setting that is missing, `null`, an empty string, or a length of 0 comes from the fallback. An empty list of words is a value.

> [!NOTE]
> A change of the settings doesn't change the slugs that are already saved.

### Invalid settings {#wrong}

If a setting is invalid, the application doesn't start, and the error has the name of the setting. A setting is invalid if the style isn't `persian` or `finglish`, the separator isn't `-` or `_`, or the length is less than 10.

If [your function](#panel) returns an invalid setting, the error goes to the log, and the package uses the fallback for all the settings.

### Use outside a Laravel application {#outside}

In Go and Rust, a program that isn't a Laravel application may set the same settings once, when it starts:

```go
err := slug.Configure(slug.Config{Style: slug.Latin, MaxLength: 80})
```

```rust
use laravel_sluggable_fa::{SluggableConfig, configure};

configure(SluggableConfig { style: "finglish".into(), max_length: 80, ..Default::default() })?;
```

## Finglish {#finglish}

> Write Persian slugs with Latin letters, and add the correct spelling of your own words.

### Accuracy {#sure}

Persian text doesn't have the short vowels, so no program can spell every word correctly. The package has a list of about 250 common words in [words.json](https://github.com/spirket/laravel-sluggable-fa/blob/main/words.json), and spells these correctly. The spelling of any other word is a guess. For example, <span dir="rtl">راحت</span> becomes `raht`.

### Adding your own words {#words}

Add the words that are important to you, such as the names of brands. A key may have several words, and you may type it with a Persian or an Arabic keyboard:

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

A new word affects only the slugs that you make after you add it. If a word or its spelling has no letter or digit, the application doesn't start.

## Limitations {#limits}

> The limits of Persian slugs, and how the package handles special letters and deleted rows.

### Persian links in other apps {#links}

Browsers show Persian links with their letters, but some apps copy them as `%D8%B7...`, with about six characters for each letter. If your links must stay short in messages, use Finglish.

### Special letters {#letters}

- <span dir="rtl">ؤ</span> becomes <span dir="rtl">و</span>, and <span dir="rtl">أ</span> becomes <span dir="rtl">ا</span>, because people write both forms. <span dir="rtl">آ</span> and <span dir="rtl">ئ</span> don't change.
- In the Persian style, the letters of other alphabets don't change. Latin letters with a mark, such as `é`, are the exception: Laravel's own function writes them plainly in both styles, and in Finglish it converts the other alphabets too. For rare letters, its result can differ a little between the three languages.

### Deleted rows {#deleted}

In PHP, if a model has `SoftDeletes`, its deleted rows keep their slugs. A new row with the same title gets a number.

### Same results in three languages {#same}

Go, Rust, and PHP make the same slugs, and their tests use the same titles. The database decides whether two slugs are equal, because collations differ.

## Migrating from other packages {#migrate}

> Move your models from eloquent-sluggable, Laravel Persian Slug, or Spatie's package, and keep the links that you already have.

This page is for PHP. The slugs in your database stay as they are, so no link breaks. The package makes a slug only for a new row, or for a row whose slug is empty.

### From pishran/laravel-persian-slug {#pishran}

This package is [abandoned](https://packagist.org/packages/pishran/laravel-persian-slug), and is built on Spatie's one. Change the trait, and the method that has the options:

```php
// Before
use Pishran\LaravelPersianSlug\HasPersianSlug;
use Spatie\Sluggable\SlugOptions;

class Post extends Model
{
    use HasPersianSlug;

    public function getSlugOptions(): SlugOptions
    {
        return SlugOptions::create()
            ->generateSlugsFrom('title')
            ->saveSlugsTo('slug');
    }
}
```

```php
// After
use Negahi\Sluggable\HasSlug;
use Negahi\Sluggable\SlugOptions;

class Post extends Model
{
    use HasSlug;

    public function slugOptions(): SlugOptions
    {
        return new SlugOptions(from: 'title', to: 'slug');
    }
}
```

With that package and Spatie's, a slug changes when its title changes. Here it stays, so that links keep working. If you want the old behavior, add `onUpdate: true`.

### From cviebrock/eloquent-sluggable {#cviebrock}

```php
// Before
use Cviebrock\EloquentSluggable\Sluggable;

class Post extends Model
{
    use Sluggable;

    public function sluggable(): array
    {
        return ['slug' => ['source' => 'title']];
    }
}
```

```php
// After
use Negahi\Sluggable\HasSlug;
use Negahi\Sluggable\SlugOptions;

class Post extends Model
{
    use HasSlug;

    public function slugOptions(): SlugOptions
    {
        return new SlugOptions(from: 'title', to: 'slug');
    }
}
```

In this package too, a slug stays when the title changes, unless `onUpdate` is `true`.

### The options with new names {#options}

| Here | Spatie and Pishran | eloquent-sluggable |
| --- | --- | --- |
| `from: 'title'` | `generateSlugsFrom('title')` | `'source' => 'title'` |
| `to: 'slug'` | `saveSlugsTo('slug')` | The key of the array |
| `onUpdate: true` | The default. `doNotGenerateSlugsOnUpdate()` turns it off | `'onUpdate' => true` |
| `separator: '_'` | `usingSeparator('_')` | `'separator' => '_'` |
| `maxLength: 50` | `slugsShouldBeNoLongerThan(50)` | `'maxLength' => 50` |
| `scope: 'shop_id'` | `extraScope(...)` | `scopeWithUniqueSlugConstraints(...)` |
| `Slug::make('...')` | None | `SlugService::createSlug(...)`, which also looks for a repeated slug |

Laravel Sluggable FA always makes unique slugs, and the first repeated title gets `-2`. It doesn't have a list of reserved words, a slug from the columns of a relation, or a slug for each language of a translated model. If you need one of these, stay with your package for that model.

### Making the old slugs again {#again}

You need this only if you want the old rows to have the new form too. For example, Laravel's own `Str::slug()` makes `kymt-tla` from <span dir="rtl">قیمت طلا</span>, and this package makes `قیمت-طلا`, or `gheymat-tala` in Finglish. A new slug is a new link, so redirect the old one if search engines or people already have it:

```php
Post::query()->lazyById()->each(function (Post $post) {
    $old = $post->slug;
    $post->update(['slug' => '']);
    // Save $old and $post->slug for your redirects.
});
```

## Upgrading {#upgrade}

> See how Laravel Sluggable FA updates affect newly generated URLs and the numbering of repeated titles.

The [changelog](https://github.com/spirket/laravel-sluggable-fa/blob/main/CHANGELOG.md) has every change. No version until now needs a change in your code.

### Upgrading to 0.2.2 {#to-two-two}

Slugs that are already saved don't change. New slugs can be different in these cases:

- The number of a repeated title is the first free one that the package finds, and not always one more than the highest. A second `iphone` beside `iphone-15` becomes `iphone-2`, and the number of a deleted row can be used again.
- With `OnUpdate`, a number that is part of the old title goes with it: <span dir="rtl">گزارش 1404</span> that becomes <span dir="rtl">گزارش</span> gets the slug `گزارش`.
- **Rust:** letters such as `Ə` stay letters. They became marks such as `@` before.

### Upgrading to 0.2.1 {#to-two-one}

New slugs can be different in two cases. Slugs that are already saved don't change.

- **Rust:** the marks of scripts such as Hindi and Thai no longer split a word, as in Go and PHP.
- **PHP:** a hamza or a madda after a stretched line or a vowel mark makes <span dir="rtl">ئ</span> or <span dir="rtl">آ</span>, as in Go and Rust.
