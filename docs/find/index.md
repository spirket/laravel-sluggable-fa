# Find a model by its Persian slug

Find the page of a link, even if someone typed the link with an Arabic keyboard.

## Finding by slug

The package cleans the text in the same way as a title. For example, <span dir="rtl">كتاب-هاي-تاريخي</span> finds the row whose slug is <span dir="rtl">کتاب-های-تاریخی</span>:

```go
post, err := slug.Find[Post](ctx, text)
```

```rust
let post = Post::slugs().find(&text).await?;
```

```php
$post = Post::findBySlug($text);
```

## Finding in a scope

If you use a scope, limit the query to it. Otherwise, you can get a row of another shop:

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

If no row has the slug, or if the text has no letter or digit, you get this result:

| Language | Result |
| --- | --- |
| **Go** | An error of type `*db.NotFoundError`, as from `model.Find` |
| **Rust** | `None` |
| **PHP** | `null` |

