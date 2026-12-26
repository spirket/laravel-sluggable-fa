# Persian slugs for Laravel models

A model makes its own slug when it is saved, and keeps it unique.

## Give a model a slug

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

## What is saved

- A second row with the same title gets `-2`, then `-3`, and so on.
- A slug that you set yourself is cleaned and made unique too. An empty one is made from the title.
- A title without any letter or digit isn't saved: the error is a 422 response.
- A link stays the same when the title changes, unless `OnUpdate` is on.

## Options

| Go | Rust | PHP | |
| --- | --- | --- | --- |
| `From` | `from` | `from` | The columns that the slug is made of, in order |
| `To` | `new` | `to` | The slug's column. It is `slug` unless set, and Rust always names it |
| `Scope` | `scope` | `scope` | Slugs are unique among the rows with the same value in this column, such as `shop_id` |
| `OnUpdate` | `on_update` | `onUpdate` | Makes a new slug when the columns change. The old link then stops working |
| `Style` | `style` | `style` | Persian or Finglish, for this model |
| `Separator` | `separator` | `separator` | `-` or `_`, for this model |
| `MaxLength` | `max_length` | `maxLength` | The most characters, for this model |

## Several columns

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

## A slug that is taken

The slug gets a number: `-2`, then `-3`, and so on. The database finds the highest number in one query, and the unique index stops two requests that arrive together.

| Saved | Slug |
| --- | --- |
| First row with the title <span dir="rtl">قیمت طلا</span> | `قیمت-طلا` |
| Second row with the same title | `قیمت-طلا-2` |
| Third row | `قیمت-طلا-3` |

## An example of each option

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

