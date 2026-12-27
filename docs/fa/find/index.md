# پیدا کردن مدل با اسلاگ فارسی

صفحه‌ی یک لینک را پیدا کنید، حتی اگر لینک با کیبورد عربی نوشته شده باشد.

## پیدا کردن با اسلاگ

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

## پیدا کردن در scope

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

## وقتی چیزی پیدا نمی‌شود

اگر هیچ ردیفی این اسلاگ را نداشته باشد یا متن بدون حرف و رقم باشد، این نتیجه را می‌گیرید:

| زبان | نتیجه |
| --- | --- |
| **Go** | خطایی از نوع `*db.NotFoundError`، مانند `model.Find` |
| **Rust** | `None` |
| **PHP** | `null` |

