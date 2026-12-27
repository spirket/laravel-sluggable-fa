# اسلاگ فینگلیش از متن فارسی

اسلاگ فارسی را با حروف لاتین بنویسید و املای درست کلمه‌های خودتان را اضافه کنید.

## دقت

در خط فارسی مصوت‌های کوتاه نوشته نمی‌شوند، بنابراین هیچ برنامه‌ای نمی‌تواند همه‌ی کلمه‌ها را درست به فینگلیش بنویسد. پکیج فهرستی از حدود ۲۵۰ کلمه‌ی پرکاربرد در [words.json](https://github.com/spirket/laravel-sluggable-fa/blob/main/words.json) دارد و آن‌ها را درست می‌نویسد. املای بقیه‌ی کلمه‌ها حدس است. مثلاً «راحت» به `raht` تبدیل می‌شود.

## افزودن کلمه‌های خودتان

کلمه‌های مهم خودتان، مانند نام برندها، را اضافه کنید. هر کلید می‌تواند چند کلمه باشد و می‌توانید آن را با کیبورد فارسی یا عربی بنویسید:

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

کلمه‌ی جدید فقط روی اسلاگ‌هایی اثر دارد که پس از افزودن آن ساخته می‌شوند. اگر کلمه یا املای آن هیچ حرف یا رقمی نداشته باشد، برنامه اجرا نمی‌شود.

