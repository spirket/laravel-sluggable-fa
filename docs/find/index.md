# Find a model by its Persian slug

A link that someone typed with an Arabic keyboard finds its page too.

## By its slug

The text is cleaned in the same way as a title, so <span dir="rtl">كتاب-هاي-تاريخي</span> finds the row whose slug is <span dir="rtl">کتاب-های-تاریخی</span>.

```go
post, err := slug.Find[Post](ctx, text)
```

```rust
let post = Post::slugs().find(&text).await?;
```

```php
$post = Post::findBySlug($text);
```

## With a scope

With a scope, limit the rows as well, or a slug of another shop can be found:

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

## When nothing is found

A text without any letter or digit finds nothing, and neither does a slug that no row has.

|  | Nothing found |
| --- | --- |
| **Go** | an error that is a `*db.NotFoundError`, as `model.Find` returns |
| **Rust** | `None` |
| **PHP** | `null` |

