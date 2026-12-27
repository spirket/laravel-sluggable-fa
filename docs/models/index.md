# Persian slugs for Laravel models

Give a model a unique slug that is made from its title when the model is saved.

## Adding a slug to a model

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

## Preparing the table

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

## Saving a slug

- A second row with the same title gets `-2` at the end of its slug, the next one gets `-3`, and so on.
- If you set the slug yourself, the package cleans it and makes it unique. If you leave it empty, the package makes it from the title.
- If the title has no letter or digit, the row isn't saved, and the error is a 422 response.
- When the title changes, the slug stays the same, unless you use `OnUpdate`.

## Setting your own slug

To choose the slug yourself, give it a value. The package cleans it in the same way as a title, and keeps it unique:

| You write | Saved slug |
| --- | --- |
| The slug <span dir="rtl">طلاي امروز!</span> | `طلای-امروز` |
| The same slug for another row | `طلای-امروز-2` |
| An empty slug, with the title <span dir="rtl">قیمت طلا</span> | `قیمت-طلا` |
| A title without a letter or a digit, such as <span dir="rtl">؟!</span> |  |

The last row isn't saved, and the error is a 422 response. In PHP, it is a validation error on the `title` field, so a form shows it beside the title.

## Adding slugs to existing rows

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

## Available options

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

## Using several columns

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

## Duplicate slugs

If another row already has the slug, the package adds a number to the end: `-2`, then `-3`, and so on:

| Saved | Slug |
| --- | --- |
| First row with the title <span dir="rtl">قیمت طلا</span> | `قیمت-طلا` |
| Second row with the same title | `قیمت-طلا-2` |
| Third row | `قیمت-طلا-3` |

The unique index answers every query, so a repeated title stays fast in a table with millions of rows. The first repeat needs two queries, and 100,000 rows with the same title need about 35. A title such as `iphone 15` doesn't change the numbers of `iphone`. If you delete a row, a later row can get its number.

## Saving the same title at the same moment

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

## Examples of the options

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

