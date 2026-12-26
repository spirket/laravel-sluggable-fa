# پیدا کردن مدل با اسلاگ فارسی

لینکی که با کیبورد عربی تایپ شده باشد هم صفحه‌اش را پیدا می‌کند.

## با اسلاگ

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

## با scope

اگر `scope` دارید، ردیف‌ها را هم محدود کنید، وگرنه ممکن است اسلاگ فروشگاه دیگری پیدا شود:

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

متنی که حرف و رقم ندارد چیزی پیدا نمی‌کند، و اسلاگی که هیچ ردیفی ندارد هم همین‌طور.

|  | پیدا نشد |
| --- | --- |
| **Go** | خطایی از نوع `*db.NotFoundError`، مثل `model.Find` |
| **Rust** | `None` |
| **PHP** | `null` |

