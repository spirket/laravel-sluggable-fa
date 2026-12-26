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

در Go، `slug.New()` را به `laravel.Options.Packages` اضافه کنید. در Rust، `SluggableServiceProvider` را به providerهای برنامه اضافه کنید. در PHP، لاراول خودش پکیج را پیدا می‌کند.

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

### چه چیزی ذخیره می‌شود {#saved}

- ردیف دوم با همان عنوان `-2` می‌گیرد، بعدی `-3` و همین‌طور تا آخر.
- اسلاگی که خودتان بدهید هم تمیز و یکتا می‌شود. اگر خالی باشد، از عنوان ساخته می‌شود.
- عنوانی که هیچ حرف و رقمی ندارد ذخیره نمی‌شود و پاسخ خطای 422 است.
- با تغییر عنوان، لینک عوض نمی‌شود، مگر `OnUpdate` روشن باشد.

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

اگر `scope` دارید، ردیف‌ها را هم محدود کنید: `slug.Find` تابع‌هایی می‌گیرد که کوئری را تغییر می‌دهند، `find_in` یک کوئری می‌گیرد و آرگومان دوم `findBySlug` هم کوئری است.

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

## تنظیمات {#settings}

> سبک، جداکننده و طول اسلاگ را برای کل برنامه انتخاب کنید.

### متغیرهای محیطی {#environment}

| متغیر | پیش‌فرض | |
| --- | --- | --- |
| `SLUG_STYLE` | `persian` | `persian` یا `finglish` |
| `SLUG_SEPARATOR` | `-` | `-` یا `_` |
| `SLUG_MAX_LENGTH` | `200` | بیشترین تعداد حرف، همراه با شماره |

### در کد {#code}

دو تنظیم دیگر در کد هستند: رقم فارسی و کلمه‌های فینگلیش خودتان. در Go با `slug.New(func(cfg *slug.Config) { ... })`، در Rust با بخش `SluggableConfig` و در PHP با فایل `config/sluggable-fa.php` که این دستور آن را می‌سازد:

```sh
php artisan vendor:publish --tag=sluggable-fa-config
```

## فینگلیش {#finglish}

> اسلاگ فینگلیش در پیام‌ها کوتاه می‌ماند. فقط کلمه‌های فهرست حتماً درست‌اند.

### چقدر مطمئن است {#sure}

فارسی مصوت‌های کوتاه را نمی‌نویسد، پس هیچ برنامه‌ای همه‌ی کلمه‌ها را درست نمی‌نویسد. کلمه‌های [words.json](https://github.com/spirket/laravel-sluggable-fa/blob/main/words.json)، حدود ۲۵۰ کلمه‌ی پرکاربرد، درست‌اند. بقیه حدس است: «راحت» می‌شود `raht`.

### کلمه‌های خودتان {#words}

نام‌های مهم خودتان، مثل برندها، را اضافه کنید. هر کلید می‌تواند چند کلمه باشد:

```go
slug.New(func(cfg *slug.Config) {
	cfg.Words = map[string]string{"دیجی‌کالا": "digikala", "راحت": "rahat"}
})
```

کلمه‌ی تازه فقط روی اسلاگ‌هایی اثر دارد که بعد از آن ساخته می‌شوند.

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
