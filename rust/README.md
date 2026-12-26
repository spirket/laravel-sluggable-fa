# laravel-sluggable-fa

URL slugs from Persian (Farsi) text for [Laravel Rust](https://github.com/laravel/rust-framework). Titles that look the same get the same slug, whichever keyboard they were typed with.

```rust
use laravel_sluggable_fa::{finglish, slug};

assert_eq!(slug("كتاب‌هاي تاريخي ۱۴۰۵"), "کتاب-های-تاریخی-1405");
assert_eq!(finglish("قیمت طلا در ۱۴۰۵"), "gheymat-tala-dar-1405");
```

A model gets a unique slug from its hooks, which [`SlugOptions`](https://docs.rs/laravel-sluggable-fa/latest/laravel_sluggable_fa/struct.SlugOptions.html) describes. Add `SluggableServiceProvider` to the application's providers to read `SLUG_STYLE`, `SLUG_SEPARATOR`, and `SLUG_MAX_LENGTH`.

The [guide](https://github.com/spirket/laravel-sluggable-fa#readme) has the options and settings, for Laravel Go and Laravel for PHP too.
