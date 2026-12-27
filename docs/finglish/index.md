# Finglish slugs from Persian text

Write Persian slugs with Latin letters, and add the correct spelling of your own words.

## Accuracy

Persian text doesn't have the short vowels, so no program can spell every word correctly. The package has a list of about 250 common words in [words.json](https://github.com/spirket/laravel-sluggable-fa/blob/main/words.json), and spells these correctly. The spelling of any other word is a guess. For example, <span dir="rtl">راحت</span> becomes `raht`.

## Adding your own words

Add the words that are important to you, such as the names of brands. A key may have several words, and you may type it with a Persian or an Arabic keyboard:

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

A new word affects only the slugs that you make after you add it. If a word or its spelling has no letter or digit, the application doesn't start.

