## نصب {#install}

> پکیج را به برنامه‌ای در Laravel برای PHP، Laravel Go یا Laravel Rust اضافه کنید.

### نصب پکیج {#get}

پکیج را در برنامه‌ی خود نصب کنید:

```sh go
go get github.com/spirket/laravel-sluggable-fa
```

```sh rust
cargo add laravel-sluggable-fa
```

```sh php
composer require spirket/laravel-sluggable-fa
```

### ثبت پکیج {#register}

در Go و Rust، پکیج را به فهرست پکیج‌های برنامه در `bootstrap/app.go` یا `src/app.rs` اضافه کنید. در PHP، لاراول خودش پکیج را پیدا می‌کند و کار دیگری لازم نیست:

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
// کاری لازم نیست. لاراول service provider پکیج را از composer.json آن می‌خواند:
// Negahi\Sluggable\SluggableServiceProvider
```

پکیج بدون هیچ [تنظیمی](../settings/) کار می‌کند.

### نسخه‌های پشتیبانی‌شده {#works-with}

| | نسخه |
| --- | --- |
| **Laravel برای PHP** | نسخه‌های ۱۰ تا ۱۳، با PHP 8.1 یا بالاتر |
| **Laravel Go** | 0.5 |
| **Laravel Rust** | 0.5 تا 0.7 |
| **دیتابیس** | SQLite، PostgreSQL و MySQL |

## مدل‌ها {#models}

> به مدل یک اسلاگ یکتا بدهید که هنگام ذخیره از عنوان آن ساخته می‌شود.

### افزودن اسلاگ به مدل {#slug}

مشخص کنید اسلاگ از کدام ستون مدل ساخته شود. پکیج هنگام ایجاد مدل، اسلاگ آن را می‌سازد:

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

### آماده کردن جدول {#table}

اسلاگ یک ستون متنی با ایندکس یکتا (unique) است:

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
> ایندکس یکتا را همیشه اضافه کنید. اگر دو درخواست هم‌زمان یک عنوان را ذخیره کنند، ممکن است هر دو یک اسلاگ بگیرند و فقط ایندکس جلوی دومی را می‌گیرد.

اگر از [scope](#options) استفاده می‌کنید، ستون آن را هم در ایندکس بیاورید:

```go
table.Unique("shop_id", "slug")
```

```rust
table.unique(["shop_id", "slug"]);
```

```php
$table->unique(['shop_id', 'slug']);
```

ستون می‌تواند nullable باشد. در این صورت نوع آن در Go برابر `*string` و در Rust برابر `Option<String>` است.

### ذخیره‌ی اسلاگ {#saved}

- اسلاگ ردیف دوم با همان عنوان در پایان `-2` می‌گیرد، ردیف بعدی `-3` و به همین ترتیب.
- اگر اسلاگ را خودتان بدهید، پکیج آن را پاک‌سازی و یکتا می‌کند. اگر خالی باشد، آن را از عنوان می‌سازد.
- اگر عنوان هیچ حرف یا رقمی نداشته باشد، ردیف ذخیره نمی‌شود و خطا یک پاسخ 422 است.
- با تغییر عنوان، اسلاگ تغییر نمی‌کند، مگر اینکه از `OnUpdate` استفاده کنید.

### تعیین اسلاگ دلخواه {#own}

برای انتخاب اسلاگ، خودتان به آن مقدار بدهید. پکیج آن را مانند عنوان پاک‌سازی می‌کند و یکتا نگه می‌دارد:

| شما می‌نویسید | اسلاگ ذخیره‌شده |
| --- | --- |
| اسلاگ «طلاي امروز!» | `طلای-امروز` |
| همان اسلاگ برای ردیف دیگر | `طلای-امروز-2` |
| اسلاگ خالی، با عنوان «قیمت طلا» | `قیمت-طلا` |
| عنوانی بدون حرف و رقم، مثل «؟!» |  |

ردیف آخر ذخیره نمی‌شود و خطا یک پاسخ 422 است. در PHP، این خطا یک خطای اعتبارسنجی روی فیلد `title` است و فرم آن را کنار عنوان نمایش می‌دهد.

### افزودن اسلاگ به ردیف‌های موجود {#existing}

ردیف‌هایی که پیش از نصب پکیج ذخیره شده‌اند اسلاگ ندارند. ابتدا یک ستون nullable اضافه کنید. سپس اسلاگ هر ردیف را برابر یک رشته‌ی خالی قرار دهید تا پکیج از ستون‌های آن اسلاگ بسازد:

```go
model.Update(ctx, &post, db.Values{"slug": ""})
```

```rust
update!(post { slug: String::new() }).await?;
```

```php
$post->update(['slug' => '']);
```

- از رشته‌ی خالی استفاده کنید، نه `NULL`. اگر ستون از قبل `NULL` باشد، نوشتن `NULL` چیزی را تغییر نمی‌دهد و پکیج فراخوانی نمی‌شود.
- همین فراخوانی برای ردیفی که عنوان آن تغییر کرده است هم اسلاگ جدید می‌سازد.
- در Rust، ستون nullable از نوع `Option<String>` و رشته‌ی خالی `Some(String::new())` است.

### گزینه‌های موجود {#options}

این گزینه‌ها را در تنظیمات اسلاگ مدل بنویسید:

| Go | Rust | PHP | توضیح |
| --- | --- | --- | --- |
| `From` | `from` | `from` | ستون‌هایی که اسلاگ به ترتیب از آن‌ها ساخته می‌شود |
| `To` | `new` | `to` | ستون اسلاگ. پیش‌فرض آن `slug` است و در Rust همیشه آن را می‌نویسید |
| `Scope` | `scope` | `scope` | اسلاگ فقط بین ردیف‌هایی یکتاست که مقدار این ستون در آن‌ها یکسان است، مانند `shop_id` |
| `OnUpdate` | `on_update` | `onUpdate` | با تغییر ستون‌ها اسلاگ جدید می‌سازد. لینک قبلی دیگر کار نمی‌کند |
| `Style` | `style` | `style` | فارسی یا فینگلیش، برای همین مدل |
| `Separator` | `separator` | `separator` | `-` یا `_`، برای همین مدل |
| `MaxLength` | `max_length` | `maxLength` | بیشترین تعداد کاراکتر، برای همین مدل |

### استفاده از چند ستون {#columns}

ستون‌ها را به ترتیب بنویسید. پکیج متن آن‌ها را با یک فاصله به هم وصل می‌کند و اسلاگ را از نتیجه می‌سازد:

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

| مقدار ذخیره‌شده | اسلاگ |
| --- | --- |
| `name`: «گوشی گلکسی»، `brand`: «سامسونگ» | `گوشی-گلکسی-سامسونگ` |

### اسلاگ تکراری {#taken}

اگر ردیف دیگری همان اسلاگ را داشته باشد، پکیج شماره‌ای به پایان آن اضافه می‌کند: `-2`، سپس `-3` و به همین ترتیب:

| مقدار ذخیره‌شده | اسلاگ |
| --- | --- |
| ردیف اول با عنوان «قیمت طلا» | `قیمت-طلا` |
| ردیف دوم با همان عنوان | `قیمت-طلا-2` |
| ردیف سوم | `قیمت-طلا-3` |

همه‌ی کوئری‌ها از ایندکس یکتا استفاده می‌کنند، پس عنوان تکراری در جدولی با میلیون‌ها ردیف هم سریع ذخیره می‌شود. اولین تکرار دو کوئری لازم دارد و ۱۰۰٬۰۰۰ ردیف با یک عنوان حدود ۳۵ کوئری. عنوانی مانند `iphone 15` روی شماره‌های `iphone` اثری ندارد. اگر ردیفی را حذف کنید، ممکن است شماره‌ی آن به ردیف بعدی برسد.

### ذخیره‌ی هم‌زمان یک عنوان {#race}

اگر دو درخواست هم‌زمان یک عنوان را ذخیره کنند، ممکن است هر دو یک شماره را انتخاب کنند. در این صورت ایندکس یکتا جلوی دومی را می‌گیرد و خطا برمی‌گردد. برای ذخیره‌ی دومی، با یک مدل تازه دوباره تلاش کنید تا پکیج شماره‌ی بعدی را انتخاب کند:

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
    fn () => random_int(10, 100), // میلی‌ثانیه
    fn ($error) => $error instanceof UniqueConstraintViolationException,
);
```

> [!IMPORTANT]
> داخل تراکنشی که از قبل باز است دوباره تلاش نکنید. PostgreSQL پس از خطا کل تراکنش را متوقف می‌کند و MySQL ممکن است ردیف دیگر را در آن نبیند. تراکنش را داخل همان بخشی بگذارید که دوباره اجرا می‌شود.

### مثال گزینه‌ها {#examples}

هر مثال یک گزینه از مدل `Post` بالا را تغییر می‌دهد.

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

**`Scope`.** هر فروشگاه اسلاگ‌های خود را دارد، بنابراین دو فروشگاه می‌توانند اسلاگ یکسان داشته باشند.

```go
slug.Options{From: []string{"name"}, Scope: []string{"shop_id"}}
```

```rust
SlugOptions::new(Self::slug).from(Self::name).scope(Self::shop_id)
```

```php
new SlugOptions(from: 'name', scope: 'shop_id')
```

| مقدار ذخیره‌شده | اسلاگ |
| --- | --- |
| فروشگاه ۱، «گوشی گلکسی» | `گوشی-گلکسی` |
| فروشگاه ۱، دوباره همان نام | `گوشی-گلکسی-2` |
| فروشگاه ۲، همان نام | `گوشی-گلکسی` |

**`OnUpdate`.** اسلاگ همراه عنوان تغییر می‌کند. لینک قبلی دیگر کار نمی‌کند، بنابراین برای صفحه‌ی عمومی یک redirect اضافه کنید.

```go
slug.Options{From: []string{"title"}, OnUpdate: true}
```

```rust
SlugOptions::new(Self::slug).from(Self::title).on_update()
```

```php
new SlugOptions(from: 'title', onUpdate: true)
```

| مقدار ذخیره‌شده | اسلاگ |
| --- | --- |
| عنوان از «قیمت طلا» به «قیمت سکه» تغییر می‌کند | `قیمت-سکه` |
| همان تغییر بدون این گزینه | `قیمت-طلا` |

**`Style`.** اسلاگ این مدل بدون توجه به تنظیمات، فینگلیش است.

```go
slug.Options{From: []string{"title"}, Style: slug.Latin}
```

```rust
SlugOptions::new(Self::slug).from(Self::title).style(Style::Finglish)
```

```php
new SlugOptions(from: 'title', style: Style::Finglish)
```

| مقدار ذخیره‌شده | اسلاگ |
| --- | --- |
| «قیمت طلا» | `gheymat-tala` |

**`Separator`.** با `_`، شماره‌ی اسلاگ تکراری هم پس از `_` می‌آید.

```go
slug.Options{From: []string{"title"}, Separator: "_"}
```

```rust
SlugOptions::new(Self::slug).from(Self::title).separator("_")
```

```php
new SlugOptions(from: 'title', separator: '_')
```

| مقدار ذخیره‌شده | اسلاگ |
| --- | --- |
| «قیمت طلا» | `قیمت_طلا` |
| دوباره همان عنوان | `قیمت_طلا_2` |

**`MaxLength`.** پکیج اسلاگ را پس از یک کلمه‌ی کامل کوتاه می‌کند و شماره‌ی اسلاگ تکراری هم در همین طول جا می‌گیرد. کمترین مقدار ۱۰ است.

```go
slug.Options{From: []string{"title"}, MaxLength: 20}
```

```rust
SlugOptions::new(Self::slug).from(Self::title).max_length(20)
```

```php
new SlugOptions(from: 'title', maxLength: 20)
```

| مقدار ذخیره‌شده | اسلاگ |
| --- | --- |
| «آموزش برنامه‌نویسی لاراول برای مبتدیان»، حداکثر ۲۰ | `آموزش-برنامه-نویسی` |
| دوباره همان عنوان | `آموزش-برنامه-نویسی-2` |

## پیدا کردن مدل {#find}

> صفحه‌ی یک لینک را پیدا کنید، حتی اگر لینک با کیبورد عربی نوشته شده باشد.

### پیدا کردن با اسلاگ {#by-slug}

پکیج متن را مانند عنوان پاک‌سازی می‌کند. مثلاً «كتاب-هاي-تاريخي» ردیفی را پیدا می‌کند که اسلاگ آن «کتاب-های-تاریخی» است:

```go
post, err := slug.Find[Post](ctx, text)
```

```rust
let post = Post::slugs().find(&text).await?;
```

```php
$post = Post::findBySlug($text);
```

### پیدا کردن در scope {#scope}

اگر از `scope` استفاده می‌کنید، کوئری را هم به آن محدود کنید. در غیر این صورت ممکن است ردیف فروشگاه دیگری را بگیرید:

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

اگر هیچ ردیفی این اسلاگ را نداشته باشد یا متن بدون حرف و رقم باشد، این نتیجه را می‌گیرید:

| زبان | نتیجه |
| --- | --- |
| **Go** | خطایی از نوع `*db.NotFoundError`، مانند `model.Find` |
| **Rust** | `None` |
| **PHP** | `null` |

## اسلاگ بدون مدل {#text}

> از هر متنی اسلاگ بسازید، با سبک تنظیمات یا فینگلیش.

### ساختن اسلاگ {#call}

یک تابع اسلاگ را با سبک [تنظیمات](../settings/) و تابع دیگر آن را به فینگلیش می‌سازد:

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

### مثال‌ها {#examples}

این اسلاگ‌ها را خود پکیج ساخته است:

| عنوان | با حروف فارسی | فینگلیش |
| --- | --- | --- |
| آموزش برنامه‌نویسی لاراول | `آموزش-برنامه-نویسی-لاراول` | `amoozesh-barnamenevisi-laravel` |
| قیمت طلا در ۱۴۰۵ | `قیمت-طلا-در-1405` | `gheymat-tala-dar-1405` |
| خانۀ ما، شهرِ ما؟ | `خانه-ما-شهر-ما` | `khane-ma-shahr-ma` |

«ي» و «ك» عربی، نیم‌فاصله، اِعراب و رقم فارسی یا عربی اسلاگ را تغییر نمی‌دهند.

### مثال‌های بیشتر {#more}

این عنوان‌ها از تست‌های مشترک Go، Rust و PHP آمده‌اند:

| عنوان | با حروف فارسی | فینگلیش |
| --- | --- | --- |
| خرید گوشی سامسونگ Galaxy S25 | `خرید-گوشی-سامسونگ-galaxy-s25` | `kharid-gooshi-samsung-galaxy-s25` |
| ۵۰٪ تخفیف ویژه! | `50-تخفیف-ویژه` | `50-takhfif-vije` |
| می‌روم به خانه | `می-روم-به-خانه` | `mi-rom-be-khane` |
| خانه‌ی ما | `خانه-ما` | `khane-ma` |
| مسئله و پاسخ مؤثر | `مسئله-و-پاسخ-موثر` | `masale-va-pasokh-moaser` |
| Café Straße | `cafe-strasse` | `cafe-strasse` |

### عنوان‌های بلند {#length}

اسلاگ حداکثر ۲۰۰ کاراکتر دارد، مگر اینکه [`SLUG_MAX_LENGTH`](../settings/#environment) را تغییر دهید. پکیج اسلاگ بلندتر را پس از یک کلمه‌ی کامل کوتاه می‌کند. فقط اگر کلمه‌ی اول از این مقدار بلندتر باشد، از وسط کلمه بریده می‌شود.

## تنظیمات {#settings}

> سبک، جداکننده و طول اسلاگ را برای کل برنامه انتخاب کنید.

### متغیرهای محیطی {#environment}

پکیج بدون هیچ تنظیمی کار می‌کند. برای تغییر مقدارهای پیش‌فرض، این متغیرها را در `.env` بنویسید:

| متغیر | پیش‌فرض | توضیح |
| --- | --- | --- |
| `SLUG_STYLE` | `persian` | سبک اسلاگ: `persian` یا `finglish` |
| `SLUG_SEPARATOR` | `-` | جداکننده‌ی کلمه‌ها: `-` یا `_` |
| `SLUG_MAX_LENGTH` | `200` | بیشترین تعداد کاراکتر، همراه با شماره‌ی پایان اسلاگ |

### تنظیمات در کد {#code}

دو تنظیم فقط در کد هستند: رقم فارسی و کلمه‌های فینگلیش خودتان. در PHP، ابتدا فایل تنظیمات را با `php artisan vendor:publish --tag=sluggable-fa-config` منتشر کنید:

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

### تنظیمات در دیتابیس {#panel}

برای اینکه مدیر سایت تنظیمات را از پنل تغییر دهد، تابعی به پکیج بدهید که آن‌ها را برگرداند. تنظیمات بالا در این حالت مقدارهای جایگزین هستند:

```go
// تنظیمات ذخیره‌شده در پنل. برنامه آن را هنگام شروع و پس از هر تغییر پر می‌کند.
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

/// تنظیمات ذخیره‌شده در پنل. برنامه آن را هنگام شروع و پس از هر تغییر پر می‌کند.
static SAVED: RwLock<Option<(String, BTreeMap<String, String>)>> = RwLock::new(None);

settings_using(|config| {
    if let Some((style, words)) = &*SAVED.read().unwrap() {
        config.style = style.clone();
        config.words = words.clone();
    }
});
```

```php
// در متد boot() از app/Providers/AppServiceProvider.php. مدل Setting از خودتان است و مقدار آن آرایه‌ای با کلیدهای config/sluggable-fa.php است:
// Setting::create(['name' => 'slugs', 'value' => ['style' => 'finglish', 'words' => ['راحت' => 'rahat']]]);
use App\Models\Setting;
use Negahi\Sluggable\Slug;

Slug::settingsUsing(fn () => Setting::firstWhere('name', 'slugs')?->value);
```

هر تغییری بدون راه‌اندازی دوباره‌ی سرور، Octane یا queue worker اعمال می‌شود:

- **PHP:** پکیج تابع را در هر درخواست و هر job یک بار، هنگام نیاز اولین اسلاگ، فراخوانی می‌کند. تابع می‌تواند از دیتابیس بخواند که یک کوئری هزینه دارد. تغییر از درخواست یا job بعدی اعمال می‌شود. در دستوری که هیچ‌وقت تمام نمی‌شود، `app()->forgetScopedInstances()` را در حلقه‌ی آن فراخوانی کنید.
- **Go و Rust:** پکیج تابع را برای هر اسلاگی که می‌سازد یا پیدا می‌کند فراخوانی می‌کند و تغییر بلافاصله اعمال می‌شود. تابع باید تنظیمات را مانند مثال بالا از حافظه بخواند و نباید اسلاگ بسازد.

تنظیمی که نوشته نشده، `null`، رشته‌ی خالی یا طول ۰ است، از مقدار جایگزین خوانده می‌شود. فهرست خالی کلمه‌ها خودش یک مقدار است.

> [!NOTE]
> تغییر تنظیمات، اسلاگ‌های ذخیره‌شده را تغییر نمی‌دهد.

### تنظیمات نامعتبر {#wrong}

اگر تنظیمی معتبر نباشد، برنامه اجرا نمی‌شود و خطا نام آن تنظیم را دارد. سبکی به جز `persian` و `finglish`، جداکننده‌ای به جز `-` و `_` و طول کمتر از ۱۰ معتبر نیستند.

اگر [تابع شما](#panel) تنظیم نامعتبری برگرداند، خطا در لاگ می‌آید و پکیج برای همه‌ی تنظیمات از مقدارهای جایگزین استفاده می‌کند.

### استفاده بیرون از لاراول {#outside}

در Go و Rust، برنامه‌ای که با لاراول نوشته نشده است می‌تواند همین تنظیمات را یک بار، هنگام شروع، تعیین کند:

```go
err := slug.Configure(slug.Config{Style: slug.Latin, MaxLength: 80})
```

```rust
use laravel_sluggable_fa::{SluggableConfig, configure};

configure(SluggableConfig { style: "finglish".into(), max_length: 80, ..Default::default() })?;
```

## فینگلیش {#finglish}

> اسلاگ فارسی را با حروف لاتین بنویسید و املای درست کلمه‌های خودتان را اضافه کنید.

### دقت {#sure}

در خط فارسی مصوت‌های کوتاه نوشته نمی‌شوند، بنابراین هیچ برنامه‌ای نمی‌تواند همه‌ی کلمه‌ها را درست به فینگلیش بنویسد. پکیج فهرستی از حدود ۲۵۰ کلمه‌ی پرکاربرد در [words.json](https://github.com/spirket/laravel-sluggable-fa/blob/main/words.json) دارد و آن‌ها را درست می‌نویسد. املای بقیه‌ی کلمه‌ها حدس است. مثلاً «راحت» به `raht` تبدیل می‌شود.

### افزودن کلمه‌های خودتان {#words}

کلمه‌های مهم خودتان، مانند نام برندها، را اضافه کنید. هر کلید می‌تواند چند کلمه باشد و می‌توانید آن را با کیبورد فارسی یا عربی بنویسید:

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

کلمه‌ی جدید فقط روی اسلاگ‌هایی اثر دارد که پس از افزودن آن ساخته می‌شوند. اگر کلمه یا املای آن هیچ حرف یا رقمی نداشته باشد، برنامه اجرا نمی‌شود.

## محدودیت‌ها {#limits}

> محدودیت‌های اسلاگ فارسی و رفتار پکیج با حروف خاص و ردیف‌های حذف‌شده.

### لینک فارسی در برنامه‌های دیگر {#links}

مرورگرها لینک فارسی را با حروف فارسی نمایش می‌دهند، اما بعضی برنامه‌ها آن را به شکل `%D8%B7...` کپی می‌کنند که برای هر حرف حدود شش کاراکتر دارد. اگر لینک باید در پیام‌ها کوتاه بماند، از فینگلیش استفاده کنید.

### حروف خاص {#letters}

- «ؤ» به «و» و «أ» به «ا» تبدیل می‌شود، چون هر دو شکل رایج است. «آ» و «ئ» تغییر نمی‌کنند.
- در سبک فارسی، حروف الفباهای دیگر تغییر نمی‌کنند. حروف لاتین نشانه‌دار مانند `é` استثنا هستند: تابع خود لاراول آن‌ها را در هر دو سبک ساده می‌کند و در فینگلیش الفباهای دیگر را هم تبدیل می‌کند. نتیجه‌ی آن برای حروف کم‌کاربرد بین سه زبان کمی متفاوت است.

### ردیف‌های حذف‌شده {#deleted}

در PHP، اگر مدل `SoftDeletes` داشته باشد، ردیف‌های حذف‌شده اسلاگ خود را نگه می‌دارند. ردیف جدید با همان عنوان شماره می‌گیرد.

### نتیجه‌ی یکسان در هر سه زبان {#same}

اسلاگ‌ها در Go، Rust و PHP یکسان هستند و تست‌های هر سه از عنوان‌های یکسان استفاده می‌کنند. برابر بودن دو اسلاگ را دیتابیس تعیین می‌کند، چون collationها متفاوت‌اند.

## مهاجرت از پکیج‌های دیگر {#migrate}

> مدل‌های خود را از eloquent-sluggable، Laravel Persian Slug یا پکیج Spatie منتقل کنید و لینک‌های فعلی را نگه دارید.

این صفحه برای PHP است. اسلاگ‌های دیتابیس شما تغییر نمی‌کنند، پس هیچ لینکی از کار نمی‌افتد. پکیج فقط برای ردیف جدید یا ردیفی که اسلاگ آن خالی است اسلاگ می‌سازد.

### از pishran/laravel-persian-slug {#pishran}

این پکیج [کنار گذاشته شده است](https://packagist.org/packages/pishran/laravel-persian-slug) و بر پایه‌ی پکیج Spatie کار می‌کند. trait و متد تنظیمات را تغییر دهید:

```php
// قبل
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
// بعد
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

در آن پکیج و پکیج Spatie، با تغییر عنوان اسلاگ هم تغییر می‌کند. در این پکیج اسلاگ ثابت می‌ماند تا لینک‌ها کار کنند. اگر رفتار قبلی را می‌خواهید، `onUpdate: true` را اضافه کنید.

### از cviebrock/eloquent-sluggable {#cviebrock}

```php
// قبل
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
// بعد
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

در آن پکیج هم با تغییر عنوان، اسلاگ ثابت می‌ماند، مگر آن‌که `onUpdate` مقدار `true` داشته باشد.

### نام جدید گزینه‌ها {#options}

| این پکیج | Spatie و Pishran | eloquent-sluggable |
| --- | --- | --- |
| `from: 'title'` | `generateSlugsFrom('title')` | `'source' => 'title'` |
| `to: 'slug'` | `saveSlugsTo('slug')` | کلید آرایه |
| `onUpdate: true` | پیش‌فرض است و `doNotGenerateSlugsOnUpdate()` آن را خاموش می‌کند | `'onUpdate' => true` |
| `separator: '_'` | `usingSeparator('_')` | `'separator' => '_'` |
| `maxLength: 50` | `slugsShouldBeNoLongerThan(50)` | `'maxLength' => 50` |
| `scope: 'shop_id'` | `extraScope(...)` | `scopeWithUniqueSlugConstraints(...)` |
| `Slug::make('...')` | ندارد | `SlugService::createSlug(...)` که تکراری بودن اسلاگ را هم بررسی می‌کند |

پکیج Laravel Sluggable FA همیشه اسلاگ یکتا می‌سازد و اولین عنوان تکراری `-2` می‌گیرد. فهرست کلمه‌های رزروشده، ساخت اسلاگ از ستون‌های یک رابطه و اسلاگ جدا برای هر زبانِ مدل‌های چندزبانه را ندارد. اگر به یکی از این‌ها نیاز دارید، برای آن مدل پکیج فعلی را نگه دارید.

### ساخت دوباره‌ی اسلاگ‌های قبلی {#again}

این کار فقط زمانی لازم است که می‌خواهید ردیف‌های قبلی هم شکل جدید را داشته باشند. برای مثال، `Str::slug()` خود لاراول از «قیمت طلا» اسلاگ `kymt-tla` می‌سازد و این پکیج `قیمت-طلا` یا در حالت فینگلیش `gheymat-tala`. اسلاگ جدید یعنی لینک جدید، پس اگر موتورهای جست‌وجو یا کاربران لینک قبلی را دارند، آن را به لینک جدید ریدایرکت کنید:

```php
Post::query()->lazyById()->each(function (Post $post) {
    $old = $post->slug;
    $post->update(['slug' => '']);
    // مقدار $old و $post->slug را برای ریدایرکت‌ها ذخیره کنید.
});
```

## به‌روزرسانی {#upgrade}

> ببینید بعد از ارتقای Laravel Sluggable FA ساخت اسلاگ جدید و شماره‌گذاری عنوان‌های تکراری چه تغییری می‌کند.

همه‌ی تغییرات در [changelog](https://github.com/spirket/laravel-sluggable-fa/blob/main/CHANGELOG.md) آمده است. تاکنون هیچ نسخه‌ای به تغییر در کد شما نیاز نداشته است.

### به‌روزرسانی به 0.2.2 {#to-two-two}

اسلاگ‌های ذخیره‌شده تغییری نمی‌کنند. اسلاگ‌های جدید در این حالت‌ها ممکن است متفاوت باشند:

- شماره‌ی عنوان تکراری اولین شماره‌ی آزادی است که پکیج پیدا می‌کند و همیشه یکی بیشتر از بزرگ‌ترین شماره نیست. `iphone` دوم در کنار `iphone-15` به `iphone-2` تبدیل می‌شود و شماره‌ی ردیف حذف‌شده ممکن است دوباره استفاده شود.
- با `OnUpdate`، عددی که بخشی از عنوان قبلی است همراه آن می‌رود: اگر «گزارش 1404» به «گزارش» تغییر کند، اسلاگ آن `گزارش` می‌شود.
- **Rust:** حروفی مانند `Ə` حرف می‌مانند. پیش‌تر به علامت‌هایی مانند `@` تبدیل می‌شدند.

### به‌روزرسانی به 0.2.1 {#to-two-one}

اسلاگ‌های جدید در دو حالت ممکن است متفاوت باشند. اسلاگ‌های ذخیره‌شده تغییری نمی‌کنند.

- **Rust:** نشانه‌های خط‌هایی مانند هندی و تایلندی دیگر کلمه را جدا نمی‌کنند، مانند Go و PHP.
- **PHP:** همزه یا مدی که پس از کشیده یا اِعراب بیاید، «ئ» یا «آ» می‌سازد، مانند Go و Rust.
