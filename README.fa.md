<div dir="rtl">

# ساخت اسلاگ فارسی و فینگلیش در لاراول | Laravel Sluggable FA

پکیج Laravel Sluggable FA از عنوان مقاله یا محصول، اسلاگ فارسی یا فینگلیش می‌سازد. تفاوت «ی» و «ک» فارسی و عربی را در نظر می‌گیرد و اسلاگ هر مدل را یکتا نگه می‌دارد. این پکیج با [Laravel Go](https://github.com/laravel/go-framework)، [Laravel Rust](https://github.com/laravel/rust-framework) و [Laravel برای PHP](https://github.com/laravel/framework) نسخه‌های ۱۰ تا ۱۳ کار می‌کند. [English](README.md)

| عنوان | با حروف فارسی | فینگلیش |
| --- | --- | --- |
| آموزش برنامه‌نویسی لاراول | `آموزش-برنامه-نویسی-لاراول` | `amoozesh-barnamenevisi-laravel` |
| قیمت طلا در ۱۴۰۵ | `قیمت-طلا-در-1405` | `gheymat-tala-dar-1405` |
| خانۀ ما، شهرِ ما؟ | `خانه-ما-شهر-ما` | `khane-ma-shahr-ma` |

- **یک اسلاگ برای همه‌ی کیبوردها:** «ي» و «ك» عربی، نیم‌فاصله، اِعراب و رقم فارسی یا عربی اسلاگ را تغییر نمی‌دهند.
- **حروف فارسی یا فینگلیش:** پکیج فهرستی از حدود ۲۵۰ کلمه‌ی پرکاربرد دارد و می‌توانید کلمه‌های خودتان را اضافه کنید.
- **اسلاگ یکتا:** اسلاگ تکراری در پایان `-2`، `-3` و به همین ترتیب می‌گیرد. برابر بودن دو اسلاگ را خود دیتابیس تعیین می‌کند.
- **لینک ثابت:** با تغییر عنوان، اسلاگ تغییر نمی‌کند، مگر اینکه خودتان بخواهید.
- **نتیجه‌ی یکسان در هر سه زبان:** تست‌های Go، Rust و PHP از عنوان‌های یکسان استفاده می‌کنند.

## نصب

پکیج را در برنامه‌ی خود نصب کنید:

</div>

| | |
| --- | --- |
| **Go** | `go get github.com/spirket/laravel-sluggable-fa` |
| **Rust** | `cargo add laravel-sluggable-fa` |
| **PHP** | `composer require spirket/laravel-sluggable-fa` |

<div dir="rtl">

در Go، `slug.New()` را به `laravel.Options.Packages` اضافه کنید. در Rust، `SluggableServiceProvider` را به providerهای برنامه اضافه کنید. در PHP، لاراول خودش پکیج را پیدا می‌کند و کار دیگری لازم نیست.

## مدل‌ها

مشخص کنید اسلاگ از کدام ستون مدل ساخته شود. پکیج هنگام ایجاد مدل، اسلاگ آن را می‌سازد.

> [!WARNING]
> برای ستون اسلاگ همیشه ایندکس یکتا (unique) اضافه کنید. اگر دو درخواست هم‌زمان یک عنوان را ذخیره کنند، ممکن است هر دو یک اسلاگ بگیرند و فقط ایندکس جلوی دومی را می‌گیرد.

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

- اگر اسلاگ را خودتان بدهید، پکیج آن را پاک‌سازی و یکتا می‌کند. اگر خالی باشد، آن را از عنوان می‌سازد.
- اگر عنوان هیچ حرف یا رقمی نداشته باشد، ردیف ذخیره نمی‌شود و خطا یک پاسخ 422 است.

### گزینه‌ها

| Go | Rust | PHP | توضیح |
| --- | --- | --- | --- |
| `From` | `from` | `from` | ستون‌هایی که اسلاگ به ترتیب از آن‌ها ساخته می‌شود |
| `To` | `new` | `to` | ستون اسلاگ. پیش‌فرض آن `slug` است و در Rust همیشه آن را می‌نویسید |
| `Scope` | `scope` | `scope` | اسلاگ فقط بین ردیف‌هایی یکتاست که مقدار این ستون در آن‌ها یکسان است، مانند `shop_id` |
| `OnUpdate` | `on_update` | `onUpdate` | با تغییر ستون‌ها اسلاگ جدید می‌سازد. لینک قبلی دیگر کار نمی‌کند |
| `Style` | `style` | `style` | فارسی یا فینگلیش، برای همین مدل |
| `Separator` | `separator` | `separator` | `-` یا `_`، برای همین مدل |
| `MaxLength` | `max_length` | `maxLength` | بیشترین تعداد کاراکتر، برای همین مدل |

این جدول برای هر گزینه یک مثال و اسلاگ ذخیره‌شده را نشان می‌دهد:

| گزینه | مقدار ذخیره‌شده | اسلاگ |
| --- | --- | --- |
| `From` با `name` و `brand` | «گوشی گلکسی» و «سامسونگ» | `گوشی-گلکسی-سامسونگ` |
| بدون گزینه، سه بار عنوان «قیمت طلا» | | `قیمت-طلا`، `قیمت-طلا-2`، `قیمت-طلا-3` |
| `Scope` با `shop_id` | یک نام در فروشگاه ۱، دوباره در فروشگاه ۱ و در فروشگاه ۲ | `گوشی-گلکسی`، `گوشی-گلکسی-2`، `گوشی-گلکسی` |
| `OnUpdate` | عنوان از «قیمت طلا» به «قیمت سکه» تغییر می‌کند | `قیمت-سکه` (بدون آن: `قیمت-طلا`) |
| `Style` با فینگلیش | «قیمت طلا» | `gheymat-tala` |
| `Separator` با `_` | دو بار «قیمت طلا» | `قیمت_طلا`، `قیمت_طلا_2` |
| `MaxLength` با ۲۰ | دو بار «آموزش برنامه‌نویسی لاراول برای مبتدیان» | `آموزش-برنامه-نویسی`، `آموزش-برنامه-نویسی-2` |

کد هر مثال در Go، Rust و PHP در [راهنما](https://spirket.github.io/laravel-sluggable-fa/fa/models/#examples) آمده است.

اگر مدل‌های شما از پکیج دیگری استفاده می‌کنند، [راهنمای مهاجرت](https://spirket.github.io/laravel-sluggable-fa/fa/migrate/) را ببینید.

## پیدا کردن مدل

پکیج متن را مانند عنوان پاک‌سازی می‌کند، بنابراین لینکی که با کیبورد عربی نوشته شده باشد هم صفحه‌ی خود را پیدا می‌کند.

</div>

| | |
| --- | --- |
| **Go** | `post, err := slug.Find[Post](ctx, text)` |
| **Rust** | `let post = Post::slugs().find(&text).await?;` |
| **PHP** | `$post = Post::findBySlug($text);` |

<div dir="rtl">

اگر از `scope` استفاده می‌کنید، کوئری را هم به آن محدود کنید: `slug.Find` تابع‌هایی می‌گیرد که کوئری را تغییر می‌دهند، `find_in` یک کوئری می‌گیرد و آرگومان دوم `findBySlug` هم کوئری است.

## اسلاگ بدون مدل

از هر متنی اسلاگ بسازید:

| | با سبک تنظیمات | فینگلیش |
| --- | --- | --- |
| **Go** | `slug.Make(text)` | `slug.Finglish(text)` |
| **Rust** | `slug(&text)` | `finglish(&text)` |
| **PHP** | `Slug::make($text)` | `Slug::finglish($text)` |

## تنظیمات

پکیج بدون هیچ تنظیمی کار می‌کند. برای تغییر مقدارهای پیش‌فرض، این متغیرها را در `.env` بنویسید:

| متغیر | پیش‌فرض | توضیح |
| --- | --- | --- |
| `SLUG_STYLE` | `persian` | سبک اسلاگ: `persian` یا `finglish` |
| `SLUG_SEPARATOR` | `-` | جداکننده‌ی کلمه‌ها: `-` یا `_` |
| `SLUG_MAX_LENGTH` | `200` | بیشترین تعداد کاراکتر، همراه با شماره‌ی پایان اسلاگ |

دو تنظیم فقط در کد هستند: رقم فارسی و کلمه‌های فینگلیش خودتان. آن‌ها را در Go با `slug.New(func(cfg *slug.Config) { ... })`، در Rust با بخش `SluggableConfig` و در PHP با فایل `config/sluggable-fa.php` تعیین کنید (دستور `php artisan vendor:publish --tag=sluggable-fa-config`).

برای نگه داشتن تنظیمات در دیتابیس، تا مدیر سایت بدون راه‌اندازی دوباره آن‌ها را تغییر دهد، از `slug.SettingsUsing` در Go، `settings_using` در Rust یا `Slug::settingsUsing` در PHP استفاده کنید. [اطلاعات بیشتر درباره‌ی تنظیمات](https://spirket.github.io/laravel-sluggable-fa/fa/settings/#panel)

### فینگلیش

در خط فارسی مصوت‌های کوتاه نوشته نمی‌شوند، بنابراین هیچ برنامه‌ای نمی‌تواند همه‌ی کلمه‌ها را درست به فینگلیش بنویسد. املای کلمه‌های [words.json](words.json) درست است و املای بقیه حدس است. مثلاً «راحت» به `raht` تبدیل می‌شود. کلمه‌های مهم خودتان، مانند نام برندها، را اضافه کنید. هر کلید می‌تواند چند کلمه باشد:

</div>

```go
slug.New(func(cfg *slug.Config) {
	cfg.Words = map[string]string{"دیجی‌کالا": "digikala", "راحت": "rahat"}
})
```

<div dir="rtl">

کلمه‌ی جدید فقط روی اسلاگ‌هایی اثر دارد که پس از افزودن آن ساخته می‌شوند.

## محدودیت‌ها

- مرورگرها لینک فارسی را با حروف فارسی نمایش می‌دهند، اما بعضی برنامه‌ها آن را به شکل `%D8%B7...` کپی می‌کنند که برای هر حرف حدود شش کاراکتر دارد. اگر لینک باید در پیام‌ها کوتاه بماند، از فینگلیش استفاده کنید.
- «ؤ» به «و» و «أ» به «ا» تبدیل می‌شود، چون هر دو شکل رایج است. «آ» و «ئ» تغییر نمی‌کنند.
- در سبک فارسی، حروف الفباهای دیگر تغییر نمی‌کنند. در فینگلیش، تابع خود لاراول آن‌ها را تبدیل می‌کند که نتیجه‌ی آن بین سه زبان کمی متفاوت است.
- در PHP، اگر مدل `SoftDeletes` داشته باشد، ردیف‌های حذف‌شده اسلاگ خود را نگه می‌دارند.

## مجوز

یکی از پکیج‌های [اسپرکت](https://spirket.github.io/fa/)، ساخته‌ی [مرتضی نگهی](https://github.com/m-negahi). [MIT](LICENSE).

</div>
