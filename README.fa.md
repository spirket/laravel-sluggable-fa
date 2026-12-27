<div dir="rtl">

# اسلاگ فارسی برای لاراول در PHP، Go و Rust

این پکیج از متن فارسی برای آدرس صفحه‌ها اسلاگ می‌سازد. با [Laravel Go](https://github.com/laravel/go-framework)، [Laravel Rust](https://github.com/laravel/rust-framework) و [Laravel برای PHP](https://github.com/laravel/framework) نسخه‌های ۱۰ تا ۱۳ کار می‌کند. [English](README.md)

| عنوان | با حروف فارسی | فینگلیش |
| --- | --- | --- |
| آموزش برنامه‌نویسی لاراول | `آموزش-برنامه-نویسی-لاراول` | `amoozesh-barnamenevisi-laravel` |
| قیمت طلا در ۱۴۰۵ | `قیمت-طلا-در-1405` | `gheymat-tala-dar-1405` |
| خانۀ ما، شهرِ ما؟ | `خانه-ما-شهر-ما` | `khane-ma-shahr-ma` |

- **یک اسلاگ برای همه‌ی کیبوردها:** «ي» و «ك» عربی، نیم‌فاصله، اِعراب و رقم فارسی یا عربی اسلاگ را عوض نمی‌کنند.
- **حروف فارسی یا فینگلیش:** فهرستی از حدود ۲۵۰ کلمه‌ی پرکاربرد دارد و می‌توانید به آن اضافه کنید.
- **اسلاگ یکتا:** برای عنوان تکراری `-2` و `-3` می‌گذارد و یکتا بودن را با قواعد خود پایگاه داده می‌سنجد.
- **لینک ثابت:** با تغییر عنوان، اسلاگ عوض نمی‌شود، مگر خودتان بخواهید.
- **نتیجه‌ی یکسان در هر سه زبان:** هر سه با عنوان‌های یکسان تست می‌شوند.

## نصب

</div>

| | |
| --- | --- |
| **Go** | `go get github.com/spirket/laravel-sluggable-fa` |
| **Rust** | `cargo add laravel-sluggable-fa` |
| **PHP** | `composer require spirket/laravel-sluggable-fa` |

<div dir="rtl">

در Go، `slug.New()` را به `laravel.Options.Packages` اضافه کنید. در Rust، `SluggableServiceProvider` را به providerهای برنامه اضافه کنید. در PHP، لاراول خودش پکیج را پیدا می‌کند.

## مدل‌ها

برای ستون اسلاگ ایندکس یکتا (unique) بگذارید. اگر دو درخواست هم‌زمان یک عنوان را ذخیره کنند، ممکن است هر دو یک اسلاگ بگیرند و فقط ایندکس جلوی دومی را می‌گیرد.

**Go**

</div>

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

<div dir="rtl">

اسلاگی که خودتان بدهید هم تمیز و یکتا می‌شود. اگر خالی باشد، از عنوان ساخته می‌شود. عنوانی که هیچ حرف و رقمی ندارد ذخیره نمی‌شود و پاسخ خطای 422 است.

### گزینه‌ها

| Go | Rust | PHP | |
| --- | --- | --- | --- |
| `From` | `from` | `from` | ستون‌هایی که اسلاگ به ترتیب از آن‌ها ساخته می‌شود |
| `To` | `new` | `to` | ستون اسلاگ. پیش‌فرض `slug` است و در Rust همیشه نام برده می‌شود |
| `Scope` | `scope` | `scope` | اسلاگ فقط بین ردیف‌هایی یکتاست که این ستونشان یکی است، مثل `shop_id` |
| `OnUpdate` | `on_update` | `onUpdate` | با تغییر ستون‌ها اسلاگ تازه می‌سازد. لینک قبلی دیگر کار نمی‌کند |
| `Style` | `style` | `style` | فارسی یا فینگلیش، برای همین مدل |
| `Separator` | `separator` | `separator` | `-` یا `_`، برای همین مدل |
| `MaxLength` | `max_length` | `maxLength` | بیشترین تعداد حرف، برای همین مدل |

یک مثال برای هر گزینه، با چیزی که پکیج ذخیره می‌کند:

| گزینه | ذخیره شده | اسلاگ |
| --- | --- | --- |
| `From` با `name` و `brand` | «گوشی گلکسی» و «سامسونگ» | `گوشی-گلکسی-سامسونگ` |
| بدون گزینه، سه بار عنوان «قیمت طلا» | | `قیمت-طلا`، `قیمت-طلا-2`، `قیمت-طلا-3` |
| `Scope` با `shop_id` | یک نام در فروشگاه ۱، دوباره در فروشگاه ۱ و در فروشگاه ۲ | `گوشی-گلکسی`، `گوشی-گلکسی-2`، `گوشی-گلکسی` |
| `OnUpdate` | عنوان از «قیمت طلا» به «قیمت سکه» عوض می‌شود | `قیمت-سکه` (بدون آن: `قیمت-طلا`) |
| `Style` با فینگلیش | «قیمت طلا» | `gheymat-tala` |
| `Separator` با `_` | دو بار «قیمت طلا» | `قیمت_طلا`، `قیمت_طلا_2` |
| `MaxLength` با ۲۰ | دو بار «آموزش برنامه‌نویسی لاراول برای مبتدیان» | `آموزش-برنامه-نویسی`، `آموزش-برنامه-نویسی-2` |

کد هر کدام در Go، Rust و PHP در [راهنما](https://spirket.github.io/laravel-sluggable-fa/fa/models/#examples) هست.

## پیدا کردن مدل

لینکی که با کیبورد عربی تایپ شده باشد هم صفحه‌اش را پیدا می‌کند.

</div>

| | |
| --- | --- |
| **Go** | `post, err := slug.Find[Post](ctx, text)` |
| **Rust** | `let post = Post::slugs().find(&text).await?;` |
| **PHP** | `$post = Post::findBySlug($text);` |

<div dir="rtl">

اگر `scope` دارید، ردیف‌ها را هم محدود کنید: `slug.Find` تابع‌هایی می‌گیرد که کوئری را تغییر می‌دهند، `find_in` یک کوئری می‌گیرد و آرگومان دوم `findBySlug` هم کوئری است.

## متن بدون مدل

| | با سبک تنظیمات | فینگلیش |
| --- | --- | --- |
| **Go** | `slug.Make(text)` | `slug.Finglish(text)` |
| **Rust** | `slug(&text)` | `finglish(&text)` |
| **PHP** | `Slug::make($text)` | `Slug::finglish($text)` |

## تنظیمات

| متغیر | پیش‌فرض | |
| --- | --- | --- |
| `SLUG_STYLE` | `persian` | `persian` یا `finglish` |
| `SLUG_SEPARATOR` | `-` | `-` یا `_` |
| `SLUG_MAX_LENGTH` | `200` | بیشترین تعداد حرف، همراه با شماره |

دو تنظیم دیگر در کد هستند: رقم فارسی و کلمه‌های فینگلیش خودتان. در Go با `slug.New(func(cfg *slug.Config) { ... })`، در Rust با بخش `SluggableConfig` و در PHP با فایل `config/sluggable-fa.php` (دستور `php artisan vendor:publish --tag=sluggable-fa-config`).

برای تنظیماتی که مدیر در پنل عوض می‌کند، از `slug.SettingsUsing` در Go، `settings_using` در Rust یا `Slug::settingsUsing` در PHP استفاده کنید. تغییر بدون راه‌اندازی دوباره اثر می‌کند. [بیشتر](https://spirket.github.io/laravel-sluggable-fa/fa/settings/#panel)

### فینگلیش

فارسی مصوت‌های کوتاه را نمی‌نویسد، پس هیچ برنامه‌ای همه‌ی کلمه‌ها را درست نمی‌نویسد. کلمه‌های [words.json](words.json) درست‌اند و بقیه حدس است: «راحت» می‌شود `raht`. نام‌های مهم خودتان، مثل برندها، را اضافه کنید. هر کلید می‌تواند چند کلمه باشد:

</div>

```go
slug.New(func(cfg *slug.Config) {
	cfg.Words = map[string]string{"دیجی‌کالا": "digikala", "راحت": "rahat"}
})
```

<div dir="rtl">

کلمه‌ی تازه فقط روی اسلاگ‌هایی اثر دارد که بعد از آن ساخته می‌شوند.

## خوب است بدانید

- مرورگر لینک فارسی را با حروف نشان می‌دهد، ولی بعضی برنامه‌ها آن را به شکل `%D8%B7...` کپی می‌کنند که برای هر حرف حدود شش کاراکتر است. اگر لینک باید در پیام کوتاه بماند، فینگلیش را انتخاب کنید.
- «ؤ» به «و» و «أ» به «ا» تبدیل می‌شود، چون مردم هر دو را می‌نویسند. «آ» و «ئ» می‌مانند.
- حروف الفباهای دیگر در سبک فارسی می‌مانند. در فینگلیش، تبدیل خود لاراول انجام می‌شود که بین سه زبان کمی فرق دارد.
- در PHP، ردیف‌های حذف‌شده‌ی مدلی که `SoftDeletes` دارد اسلاگشان را نگه می‌دارند.

## مجوز

یکی از پکیج‌های [اسپرکت](https://spirket.github.io/fa/)، ساختهٔ [مرتضی نگهی](https://github.com/m-negahi). [MIT](LICENSE).

</div>
