# اسلاگ فینگلیش از متن فارسی

اسلاگ فینگلیش در پیام‌ها کوتاه می‌ماند. فقط کلمه‌های فهرست حتماً درست‌اند.

## چقدر مطمئن است

فارسی مصوت‌های کوتاه را نمی‌نویسد، پس هیچ برنامه‌ای همه‌ی کلمه‌ها را درست نمی‌نویسد. کلمه‌های [words.json](https://github.com/spirket/laravel-sluggable-fa/blob/main/words.json)، حدود ۲۵۰ کلمه‌ی پرکاربرد، درست‌اند. بقیه حدس است: «راحت» می‌شود `raht`.

## کلمه‌های خودتان

نام‌های مهم خودتان، مثل برندها، را اضافه کنید. هر کلید می‌تواند چند کلمه باشد و حروف کیبورد عربی در کلید با حروف فارسی یکی هستند.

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

| متن | بدون کلمه‌ها | با کلمه‌ها |
| --- | --- | --- |
| «خرید راحت از دیجی‌کالا» | `kharid-raht-az-diji-kala` | `kharid-rahat-az-digikala` |

کلمه‌ی تازه فقط روی اسلاگ‌هایی اثر دارد که بعد از آن ساخته می‌شوند. کلمه یا املایی که حرف و رقم ندارد، هنگام شروع برنامه خطاست.

