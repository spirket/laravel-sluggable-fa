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

With a scope, limit the rows as well: `slug.Find` takes functions that change the query, `find_in` takes a query, and `findBySlug` takes one as its second argument.

