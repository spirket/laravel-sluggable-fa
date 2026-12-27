# Finglish slugs from Persian text

Finglish slugs are short in messages. Only the words in the list are sure to be right.

## How sure it is

Persian doesn't write its short vowels, so no program can spell every word correctly. Words in [words.json](https://github.com/spirket/laravel-sluggable-fa/blob/main/words.json), about 250 common ones, are right. The others are a guess: <span dir="rtl">راحت</span> becomes `raht`.

## Your own words

Add the names that matter to you, such as brands. A key can have several words, and an Arabic keyboard's letters in a key are the same as the Persian ones.

```go
// bootstrap/app.go
slug.New(func(cfg *slug.Config) {
	cfg.PersianDigits = true
	cfg.Words = map[string]string{"دیجی‌کالا": "digikala", "راحت": "rahat"}
})
```

```rust
// src/app.rs
use laravel::Application;
use laravel_sluggable_fa::SluggableConfig;

Application::configure().with_config(|config, _env| {
    let slugs = config.section_mut::<SluggableConfig>();
    slugs.persian_digits = true;
    slugs.words.insert("دیجی‌کالا".into(), "digikala".into());
    slugs.words.insert("راحت".into(), "rahat".into());
});
```

```php
// config/sluggable-fa.php
return [
    'persian_digits' => true,
    'words' => ['دیجی‌کالا' => 'digikala', 'راحت' => 'rahat'],
];
```

| Text | Without the words | With them |
| --- | --- | --- |
| <span dir="rtl">خرید راحت از دیجی‌کالا</span> | `kharid-raht-az-diji-kala` | `kharid-rahat-az-digikala` |

A new word changes only the slugs that are made after it. A word or a spelling without any letter or digit is an error when the application starts.

