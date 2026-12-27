# اسلاگ فارسی برای مدل‌های لاراول

به مدل یک اسلاگ یکتا بدهید که هنگام ذخیره از عنوان آن ساخته می‌شود.

## افزودن اسلاگ به مدل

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

## آماده کردن جدول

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

## ذخیره‌ی اسلاگ

- اسلاگ ردیف دوم با همان عنوان در پایان `-2` می‌گیرد، ردیف بعدی `-3` و به همین ترتیب.
- اگر اسلاگ را خودتان بدهید، پکیج آن را پاک‌سازی و یکتا می‌کند. اگر خالی باشد، آن را از عنوان می‌سازد.
- اگر عنوان هیچ حرف یا رقمی نداشته باشد، ردیف ذخیره نمی‌شود و خطا یک پاسخ 422 است.
- با تغییر عنوان، اسلاگ تغییر نمی‌کند، مگر اینکه از `OnUpdate` استفاده کنید.

## تعیین اسلاگ دلخواه

برای انتخاب اسلاگ، خودتان به آن مقدار بدهید. پکیج آن را مانند عنوان پاک‌سازی می‌کند و یکتا نگه می‌دارد:

| شما می‌نویسید | اسلاگ ذخیره‌شده |
| --- | --- |
| اسلاگ «طلاي امروز!» | `طلای-امروز` |
| همان اسلاگ برای ردیف دیگر | `طلای-امروز-2` |
| اسلاگ خالی، با عنوان «قیمت طلا» | `قیمت-طلا` |
| عنوانی بدون حرف و رقم، مثل «؟!» |  |

ردیف آخر ذخیره نمی‌شود و خطا یک پاسخ 422 است. در PHP، این خطا یک خطای اعتبارسنجی روی فیلد `title` است و فرم آن را کنار عنوان نمایش می‌دهد.

## افزودن اسلاگ به ردیف‌های موجود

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

## گزینه‌های موجود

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

## استفاده از چند ستون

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

## اسلاگ تکراری

اگر ردیف دیگری همان اسلاگ را داشته باشد، پکیج شماره‌ای به پایان آن اضافه می‌کند: `-2`، سپس `-3` و به همین ترتیب. بزرگ‌ترین شماره با یک کوئری پیدا می‌شود:

| مقدار ذخیره‌شده | اسلاگ |
| --- | --- |
| ردیف اول با عنوان «قیمت طلا» | `قیمت-طلا` |
| ردیف دوم با همان عنوان | `قیمت-طلا-2` |
| ردیف سوم | `قیمت-طلا-3` |

## مثال گزینه‌ها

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

