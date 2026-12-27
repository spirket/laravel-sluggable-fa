## نصب {#install}

> پکیج را به برنامه‌ای در Laravel Go، Laravel Rust یا Laravel برای PHP اضافه کنید.

### دریافت پکیج {#get}

```sh go
go get github.com/spirket/laravel-sluggable-fa
```

```sh rust
cargo add laravel-sluggable-fa
```

```sh php
composer require spirket/laravel-sluggable-fa
```

### معرفی به برنامه {#register}

هر برنامه پکیج‌هایش را در یک فایل معرفی می‌کند: `bootstrap/app.go` در Laravel Go و `src/app.rs` در Laravel Rust. در PHP، لاراول خودش پکیج را پیدا می‌کند.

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
// لازم نیست چیزی اضافه کنید. لاراول service provider خود پکیج را از composer.json آن می‌خواند:
// Negahi\Sluggable\SluggableServiceProvider
```

تنظیمات صفحه‌های بعد در Go و Rust در همین فایل نوشته می‌شوند و در PHP در `config/sluggable-fa.php`.

### سازگاری {#works-with}

| | |
| --- | --- |
| **Laravel برای PHP** | نسخه‌های ۱۰ تا ۱۳، با PHP 8.1 یا بالاتر |
| **Laravel Go** | 0.5 |
| **Laravel Rust** | 0.5 و 0.6 |
| **پایگاه داده** | SQLite، PostgreSQL و MySQL |

## مدل‌ها {#models}

> مدل هنگام ذخیره اسلاگ خودش را می‌سازد و آن را یکتا نگه می‌دارد.

### اسلاگ برای مدل {#slug}

برای ستون اسلاگ ایندکس یکتا (unique) بگذارید. اگر دو درخواست هم‌زمان یک عنوان را ذخیره کنند، ممکن است هر دو یک اسلاگ بگیرند و فقط ایندکس جلوی دومی را می‌گیرد.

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

### جدول {#table}

اسلاگ یک ستون متنی با ایندکس یکتاست.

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

اگر `scope` دارید، ستون آن هم در ایندکس می‌آید:

```go
table.Unique("shop_id", "slug")
```

```rust
table.unique(["shop_id", "slug"]);
```

```php
$table->unique(['shop_id', 'slug']);
```

ستون می‌تواند `NULL` هم بپذیرد: در Go یک `*string`، در Rust یک `Option<String>` و در PHP یک ستون nullable.

### چه چیزی ذخیره می‌شود {#saved}

- ردیف دوم با همان عنوان `-2` می‌گیرد، بعدی `-3` و همین‌طور تا آخر.
- اسلاگی که خودتان بدهید هم تمیز و یکتا می‌شود. اگر خالی باشد، از عنوان ساخته می‌شود.
- عنوانی که هیچ حرف و رقمی ندارد ذخیره نمی‌شود و پاسخ خطای 422 است.
- با تغییر عنوان، لینک عوض نمی‌شود، مگر `OnUpdate` روشن باشد.

### اسلاگ دلخواه {#own}

اگر می‌خواهید اسلاگ را خودتان انتخاب کنید، به آن مقدار بدهید. پکیج آن را مثل عنوان تمیز می‌کند و یکتا نگه می‌دارد.

| شما می‌نویسید | اسلاگ ذخیره‌شده |
| --- | --- |
| اسلاگ «طلاي امروز!» | `طلای-امروز` |
| همان اسلاگ برای ردیف دیگر | `طلای-امروز-2` |
| اسلاگ خالی، با عنوان «قیمت طلا» | `قیمت-طلا` |
| عنوانی بدون حرف و رقم، مثل «؟!» |  |

آخری ذخیره نمی‌شود و خطا یک پاسخ 422 است. در PHP خطای اعتبارسنجی روی فیلد `title` است، پس فرم آن را کنار عنوان نشان می‌دهد.

### ردیف‌هایی که از قبل هستند {#existing}

ردیفی که قبل از نصب پکیج ذخیره شده اسلاگ ندارد. ستون را طوری اضافه کنید که `NULL` بپذیرد، بعد در هر ردیف یک متن خالی بنویسید تا پکیج از ستون‌هایش اسلاگ بسازد. متن خالی بنویسید، نه `NULL`: نوشتنی که چیزی را عوض نمی‌کند به پکیج نمی‌رسد. همین کار برای ردیفی که عنوانش عوض شده هم اسلاگ تازه می‌سازد.

```go
model.Update(ctx, &post, db.Values{"slug": ""})
```

```rust
update!(post { slug: String::new() }).await?;
```

```php
$post->update(['slug' => '']);
```

در Rust ستونی که `NULL` می‌پذیرد `Option<String>` است و متن خالی `Some(String::new())` است.

### گزینه‌ها {#options}

| Go | Rust | PHP | |
| --- | --- | --- | --- |
| `From` | `from` | `from` | ستون‌هایی که اسلاگ به ترتیب از آن‌ها ساخته می‌شود |
| `To` | `new` | `to` | ستون اسلاگ. پیش‌فرض `slug` است و در Rust همیشه نام برده می‌شود |
| `Scope` | `scope` | `scope` | اسلاگ فقط بین ردیف‌هایی یکتاست که این ستونشان یکی است، مثل `shop_id` |
| `OnUpdate` | `on_update` | `onUpdate` | با تغییر ستون‌ها اسلاگ تازه می‌سازد. لینک قبلی دیگر کار نمی‌کند |
| `Style` | `style` | `style` | فارسی یا فینگلیش، برای همین مدل |
| `Separator` | `separator` | `separator` | `-` یا `_`، برای همین مدل |
| `MaxLength` | `max_length` | `maxLength` | بیشترین تعداد حرف، برای همین مدل |

### چند ستون {#columns}

ستون‌ها را به ترتیب نام ببرید. متن آن‌ها با یک فاصله به هم وصل می‌شود و اسلاگ از کل آن ساخته می‌شود.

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

| ذخیره شده | اسلاگ |
| --- | --- |
| `name`: «گوشی گلکسی»، `brand`: «سامسونگ» | `گوشی-گلکسی-سامسونگ` |

### اسلاگی که قبلاً هست {#taken}

اسلاگ شماره می‌گیرد: `-2`، بعد `-3` و همین‌طور تا آخر. پایگاه داده بزرگ‌ترین شماره را با یک کوئری پیدا می‌کند و ایندکس یکتا جلوی دو درخواست هم‌زمان را می‌گیرد.

| ذخیره شده | اسلاگ |
| --- | --- |
| ردیف اول با عنوان «قیمت طلا» | `قیمت-طلا` |
| ردیف دوم با همان عنوان | `قیمت-طلا-2` |
| ردیف سوم | `قیمت-طلا-3` |

### یک مثال برای هر گزینه {#examples}

هر مثال یک گزینه از مدل `Post` بالا را عوض می‌کند. نتیجه‌ها از خود پکیج هستند.

**`To`.** اسلاگ در ستون `link` ذخیره می‌شود.

```go
slug.Options{From: []string{"title"}, To: "link"}
```

```rust
SlugOptions::new(Self::link).from(Self::title)
```

```php
new SlugOptions(from: 'title', to: 'link')
```

**`Scope`.** هر فروشگاه اسلاگ‌های خودش را دارد، پس دو فروشگاه می‌توانند اسلاگ یکسان داشته باشند.

```go
slug.Options{From: []string{"name"}, Scope: []string{"shop_id"}}
```

```rust
SlugOptions::new(Self::slug).from(Self::name).scope(Self::shop_id)
```

```php
new SlugOptions(from: 'name', scope: 'shop_id')
```

| ذخیره شده | اسلاگ |
| --- | --- |
| فروشگاه ۱، «گوشی گلکسی» | `گوشی-گلکسی` |
| فروشگاه ۱، دوباره همان نام | `گوشی-گلکسی-2` |
| فروشگاه ۲، همان نام | `گوشی-گلکسی` |

**`OnUpdate`.** اسلاگ همراه عنوان عوض می‌شود. لینک قبلی دیگر کار نمی‌کند، پس برای صفحه‌ی عمومی redirect بگذارید.

```go
slug.Options{From: []string{"title"}, OnUpdate: true}
```

```rust
SlugOptions::new(Self::slug).from(Self::title).on_update()
```

```php
new SlugOptions(from: 'title', onUpdate: true)
```

| ذخیره شده | اسلاگ |
| --- | --- |
| عنوان از «قیمت طلا» به «قیمت سکه» عوض می‌شود | `قیمت-سکه` |
| همان تغییر بدون این گزینه | `قیمت-طلا` |

**`Style`.** اسلاگ این مدل فینگلیش است، تنظیمات هر چه باشد.

```go
slug.Options{From: []string{"title"}, Style: slug.Latin}
```

```rust
SlugOptions::new(Self::slug).from(Self::title).style(Style::Finglish)
```

```php
new SlugOptions(from: 'title', style: Style::Finglish)
```

| ذخیره شده | اسلاگ |
| --- | --- |
| «قیمت طلا» | `gheymat-tala` |

**`Separator`.** با `_`، شماره‌ی اسلاگ تکراری هم بعد از `_` می‌آید.

```go
slug.Options{From: []string{"title"}, Separator: "_"}
```

```rust
SlugOptions::new(Self::slug).from(Self::title).separator("_")
```

```php
new SlugOptions(from: 'title', separator: '_')
```

| ذخیره شده | اسلاگ |
| --- | --- |
| «قیمت طلا» | `قیمت_طلا` |
| دوباره همان عنوان | `قیمت_طلا_2` |

**`MaxLength`.** اسلاگ بعد از یک کلمه‌ی کامل بریده می‌شود و شماره‌ی اسلاگ تکراری هم در همین طول جا می‌گیرد. کمترین مقدار ۱۰ است.

```go
slug.Options{From: []string{"title"}, MaxLength: 20}
```

```rust
SlugOptions::new(Self::slug).from(Self::title).max_length(20)
```

```php
new SlugOptions(from: 'title', maxLength: 20)
```

| ذخیره شده | اسلاگ |
| --- | --- |
| «آموزش برنامه‌نویسی لاراول برای مبتدیان»، حداکثر ۲۰ | `آموزش-برنامه-نویسی` |
| دوباره همان عنوان | `آموزش-برنامه-نویسی-2` |

## پیدا کردن مدل {#find}

> لینکی که با کیبورد عربی تایپ شده باشد هم صفحه‌اش را پیدا می‌کند.

### با اسلاگ {#by-slug}

متن مثل عنوان تمیز می‌شود، پس «كتاب-هاي-تاريخي» ردیفی را پیدا می‌کند که اسلاگش «کتاب-های-تاریخی» است.

```go
post, err := slug.Find[Post](ctx, text)
```

```rust
let post = Post::slugs().find(&text).await?;
```

```php
$post = Post::findBySlug($text);
```

### با scope {#scope}

اگر `scope` دارید، ردیف‌ها را هم محدود کنید، وگرنه ممکن است اسلاگ فروشگاه دیگری پیدا شود:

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

### وقتی چیزی پیدا نمی‌شود {#none}

متنی که حرف و رقم ندارد چیزی پیدا نمی‌کند، و اسلاگی که هیچ ردیفی ندارد هم همین‌طور.

|  | پیدا نشد |
| --- | --- |
| **Go** | خطایی از نوع `*db.NotFoundError`، مثل `model.Find` |
| **Rust** | `None` |
| **PHP** | `null` |

## متن بدون مدل {#text}

> از هر متنی اسلاگ بسازید، با سبک تنظیمات یا فینگلیش.

### یک فراخوانی {#call}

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

### اسلاگ چه شکلی است {#examples}

| عنوان | با حروف فارسی | فینگلیش |
| --- | --- | --- |
| آموزش برنامه‌نویسی لاراول | `آموزش-برنامه-نویسی-لاراول` | `amoozesh-barnamenevisi-laravel` |
| قیمت طلا در ۱۴۰۵ | `قیمت-طلا-در-1405` | `gheymat-tala-dar-1405` |
| خانۀ ما، شهرِ ما؟ | `خانه-ما-شهر-ما` | `khane-ma-shahr-ma` |

«ي» و «ك» عربی، نیم‌فاصله، اِعراب و رقم فارسی یا عربی اسلاگ را عوض نمی‌کنند.

### عنوان‌های بیشتر {#more}

این‌ها از تست‌هایی هستند که Go، Rust و PHP مشترک دارند.

| عنوان | با حروف فارسی | فینگلیش |
| --- | --- | --- |
| خرید گوشی سامسونگ Galaxy S25 | `خرید-گوشی-سامسونگ-galaxy-s25` | `kharid-gooshi-samsung-galaxy-s25` |
| ۵۰٪ تخفیف ویژه! | `50-تخفیف-ویژه` | `50-takhfif-vije` |
| می‌روم به خانه | `می-روم-به-خانه` | `mi-rom-be-khane` |
| خانه‌ی ما | `خانه-ما` | `khane-ma` |
| مسئله و پاسخ مؤثر | `مسئله-و-پاسخ-موثر` | `masale-va-pasokh-moaser` |
| Café Straße | `cafe-strasse` | `cafe-strasse` |

### عنوان‌های بلند {#length}

اسلاگ حداکثر ۲۰۰ حرف دارد، مگر تنظیمات چیز دیگری بگوید. بعد از یک کلمه‌ی کامل بریده می‌شود و تا وقتی برش کوتاه‌تری ممکن است، وسط کلمه بریده نمی‌شود.

## تنظیمات {#settings}

> سبک، جداکننده و طول اسلاگ را برای کل برنامه انتخاب کنید.

### متغیرهای محیطی {#environment}

| متغیر | پیش‌فرض | |
| --- | --- | --- |
| `SLUG_STYLE` | `persian` | `persian` یا `finglish` |
| `SLUG_SEPARATOR` | `-` | `-` یا `_` |
| `SLUG_MAX_LENGTH` | `200` | بیشترین تعداد حرف، همراه با شماره |

### در کد {#code}

دو تنظیم دیگر در کد هستند: رقم فارسی و کلمه‌های فینگلیش خودتان. در PHP این دستور فایل را می‌سازد: `php artisan vendor:publish --tag=sluggable-fa-config`.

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

| متن | بدون آن | با `PersianDigits` |
| --- | --- | --- |
| «قیمت طلا در 1405» | `قیمت-طلا-در-1405` | `قیمت-طلا-در-۱۴۰۵` |

اسلاگ فینگلیش همیشه رقم لاتین دارد.

### از پنل {#panel}

اگر مدیر تنظیمات را در پنل عوض می‌کند، تابعی به پکیج بدهید که آن‌ها را برگرداند. این کار اختیاری است و تنظیمات بالا جایگزین آن هستند:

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

پکیج این تابع را بارها صدا می‌زند، پس تغییر بدون راه‌اندازی دوباره‌ی سرور، Octane یا queue worker اثر می‌کند:

- **PHP:** در هر درخواست و هر job یک بار، وقتی اولین اسلاگ به تنظیمات نیاز دارد. تابع می‌تواند از پایگاه داده بخواند، که یک query هزینه دارد. تغییر از درخواست یا job بعدی اثر می‌کند. اگر دستوری از خودتان دارید که هیچ‌وقت تمام نمی‌شود، در حلقه‌ی آن `app()->forgetScopedInstances()` را صدا بزنید.
- **Go و Rust:** برای هر اسلاگی که ساخته یا پیدا می‌شود، پس تغییر همان لحظه اثر می‌کند. تابع آنچه را برنامه در حافظه دارد می‌خواند، مثل نمونه‌ی بالا، و خودش نمی‌تواند اسلاگ بسازد.

اسلاگ‌هایی که ذخیره شده‌اند همان‌طور می‌مانند.

تنظیمی که نباشد، `null` باشد، متن خالی باشد یا طول ۰ باشد از تنظیمات جایگزین می‌آید. فهرست خالی کلمه‌ها همان‌طور که هست استفاده می‌شود.

### تنظیم اشتباه {#wrong}

برنامه با تنظیمی که قابل استفاده نیست بالا نمی‌آید و خطا نام آن را می‌گوید: سبکی جز `persian` و `finglish`، جداکننده‌ای جز `-` و `_`، یا طول کمتر از ۱۰. اگر [تابع شما](#panel) چنین تنظیمی برگرداند، خطا در log نوشته می‌شود و تنظیمات جایگزین به جای کل جواب می‌آید.

### بیرون از برنامه‌ی لاراول {#outside}

یک برنامه‌ی خط فرمان یا اسکریپت که پکیج را نصب نمی‌کند می‌تواند همین تنظیمات را یک بار، هنگام شروع، بدهد:

```go
err := slug.Configure(slug.Config{Style: slug.Latin, MaxLength: 80})
```

```rust
use laravel_sluggable_fa::{SluggableConfig, configure};

configure(SluggableConfig { style: "finglish".into(), max_length: 80, ..Default::default() })?;
```

## فینگلیش {#finglish}

> اسلاگ فینگلیش در پیام‌ها کوتاه می‌ماند. فقط کلمه‌های فهرست حتماً درست‌اند.

### چقدر مطمئن است {#sure}

فارسی مصوت‌های کوتاه را نمی‌نویسد، پس هیچ برنامه‌ای همه‌ی کلمه‌ها را درست نمی‌نویسد. کلمه‌های [words.json](https://github.com/spirket/laravel-sluggable-fa/blob/main/words.json)، حدود ۲۵۰ کلمه‌ی پرکاربرد، درست‌اند. بقیه حدس است: «راحت» می‌شود `raht`.

### کلمه‌های خودتان {#words}

نام‌های مهم خودتان، مثل برندها، را اضافه کنید. هر کلید می‌تواند چند کلمه باشد و حروف کیبورد عربی در کلید با حروف فارسی یکی هستند.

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

| متن | بدون کلمه‌ها | با کلمه‌ها |
| --- | --- | --- |
| «خرید راحت از دیجی‌کالا» | `kharid-raht-az-diji-kala` | `kharid-rahat-az-digikala` |

کلمه‌ی تازه فقط روی اسلاگ‌هایی اثر دارد که بعد از آن ساخته می‌شوند. کلمه یا املایی که حرف و رقم ندارد، هنگام شروع برنامه خطاست.

## خوب است بدانید {#limits}

> محدودیت‌های پکیج و دلیل انتخاب‌هایش.

### لینک فارسی در برنامه‌های دیگر {#links}

مرورگر لینک فارسی را با حروف نشان می‌دهد، ولی بعضی برنامه‌ها آن را به شکل `%D8%B7...` کپی می‌کنند که برای هر حرف حدود شش کاراکتر است. اگر لینک باید در پیام کوتاه بماند، فینگلیش را انتخاب کنید.

### حروف {#letters}

- «ؤ» به «و» و «أ» به «ا» تبدیل می‌شود، چون مردم هر دو را می‌نویسند. «آ» و «ئ» می‌مانند.
- حروف الفباهای دیگر در سبک فارسی می‌مانند. در فینگلیش، تبدیل خود لاراول انجام می‌شود که بین سه زبان کمی فرق دارد.

### ردیف‌های حذف‌شده {#deleted}

در PHP، ردیف‌های حذف‌شده‌ی مدلی که `SoftDeletes` دارد اسلاگشان را نگه می‌دارند.

### یکسان در هر سه زبان {#same}

Go، Rust و PHP اسلاگ یکسان می‌سازند و با عنوان‌های یکسان تست می‌شوند. یکی بودن دو اسلاگ را پایگاه داده تعیین می‌کند، نه کد، چون collationها فرق دارند.
