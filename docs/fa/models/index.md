# اسلاگ فارسی برای مدل‌های لاراول

مدل هنگام ذخیره اسلاگ خودش را می‌سازد و آن را یکتا نگه می‌دارد.

## اسلاگ برای مدل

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

## جدول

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

## چه چیزی ذخیره می‌شود

- ردیف دوم با همان عنوان `-2` می‌گیرد، بعدی `-3` و همین‌طور تا آخر.
- اسلاگی که خودتان بدهید هم تمیز و یکتا می‌شود. اگر خالی باشد، از عنوان ساخته می‌شود.
- عنوانی که هیچ حرف و رقمی ندارد ذخیره نمی‌شود و پاسخ خطای 422 است.
- با تغییر عنوان، لینک عوض نمی‌شود، مگر `OnUpdate` روشن باشد.

## اسلاگ دلخواه

اگر می‌خواهید اسلاگ را خودتان انتخاب کنید، به آن مقدار بدهید. پکیج آن را مثل عنوان تمیز می‌کند و یکتا نگه می‌دارد.

| شما می‌نویسید | اسلاگ ذخیره‌شده |
| --- | --- |
| اسلاگ «طلاي امروز!» | `طلای-امروز` |
| همان اسلاگ برای ردیف دیگر | `طلای-امروز-2` |
| اسلاگ خالی، با عنوان «قیمت طلا» | `قیمت-طلا` |
| عنوانی بدون حرف و رقم، مثل «؟!» |  |

آخری ذخیره نمی‌شود و خطا یک پاسخ 422 است. در PHP خطای اعتبارسنجی روی فیلد `title` است، پس فرم آن را کنار عنوان نشان می‌دهد.

## ردیف‌هایی که از قبل هستند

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

## گزینه‌ها

| Go | Rust | PHP | |
| --- | --- | --- | --- |
| `From` | `from` | `from` | ستون‌هایی که اسلاگ به ترتیب از آن‌ها ساخته می‌شود |
| `To` | `new` | `to` | ستون اسلاگ. پیش‌فرض `slug` است و در Rust همیشه نام برده می‌شود |
| `Scope` | `scope` | `scope` | اسلاگ فقط بین ردیف‌هایی یکتاست که این ستونشان یکی است، مثل `shop_id` |
| `OnUpdate` | `on_update` | `onUpdate` | با تغییر ستون‌ها اسلاگ تازه می‌سازد. لینک قبلی دیگر کار نمی‌کند |
| `Style` | `style` | `style` | فارسی یا فینگلیش، برای همین مدل |
| `Separator` | `separator` | `separator` | `-` یا `_`، برای همین مدل |
| `MaxLength` | `max_length` | `maxLength` | بیشترین تعداد حرف، برای همین مدل |

## چند ستون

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

## اسلاگی که قبلاً هست

اسلاگ شماره می‌گیرد: `-2`، بعد `-3` و همین‌طور تا آخر. پایگاه داده بزرگ‌ترین شماره را با یک کوئری پیدا می‌کند و ایندکس یکتا جلوی دو درخواست هم‌زمان را می‌گیرد.

| ذخیره شده | اسلاگ |
| --- | --- |
| ردیف اول با عنوان «قیمت طلا» | `قیمت-طلا` |
| ردیف دوم با همان عنوان | `قیمت-طلا-2` |
| ردیف سوم | `قیمت-طلا-3` |

## یک مثال برای هر گزینه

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

