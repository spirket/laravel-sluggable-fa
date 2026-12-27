# تنظیمات Laravel Sluggable FA

سبک، جداکننده و طول اسلاگ را برای کل برنامه انتخاب کنید.

## متغیرهای محیطی

| متغیر | پیش‌فرض | |
| --- | --- | --- |
| `SLUG_STYLE` | `persian` | `persian` یا `finglish` |
| `SLUG_SEPARATOR` | `-` | `-` یا `_` |
| `SLUG_MAX_LENGTH` | `200` | بیشترین تعداد حرف، همراه با شماره |

## در کد

دو تنظیم دیگر در کد هستند: رقم فارسی و کلمه‌های فینگلیش خودتان. در PHP این دستور فایل را می‌سازد: `php artisan vendor:publish --tag=sluggable-fa-config`.

```go
// bootstrap/app.go
Packages: []laravel.Package{
	slug.New(func(cfg *slug.Config) {
		cfg.PersianDigits = true
		cfg.Words = map[string]string{"دیجی‌کالا": "digikala", "راحت": "rahat"}
	}),
},
```

```rust
// src/app.rs
use laravel_sluggable_fa::SluggableConfig;

Application::configure()
    .with_providers(|providers| {
        providers.add(SluggableServiceProvider);
    })
    .with_config(|config, _env| {
        let slugs = config.section_mut::<SluggableConfig>();
        slugs.persian_digits = true;
        slugs.words.insert("دیجی‌کالا".into(), "digikala".into());
        slugs.words.insert("راحت".into(), "rahat".into());
    })
```

```php
// config/sluggable-fa.php
return [
    'persian_digits' => true,
    'words' => ['دیجی‌کالا' => 'digikala', 'راحت' => 'rahat'],
];
```

| متن | بدون آن | با `PersianDigits` |
| --- | --- | --- |
| «قیمت طلا در 1405» | `قیمت-طلا-در-1405` | `قیمت-طلا-در-۱۴۰۵` |

اسلاگ فینگلیش همیشه رقم لاتین دارد.

## تنظیم اشتباه

برنامه با تنظیمی که قابل استفاده نیست بالا نمی‌آید و خطا نام آن را می‌گوید: سبکی جز `persian` و `finglish`، جداکننده‌ای جز `-` و `_`، یا طول کمتر از ۱۰.

## بیرون از برنامه‌ی لاراول

یک برنامه‌ی خط فرمان یا اسکریپت که پکیج را نصب نمی‌کند می‌تواند همین تنظیمات را یک بار، هنگام شروع، بدهد:

```go
err := slug.Configure(slug.Config{Style: slug.Latin, MaxLength: 80})
```

```rust
use laravel_sluggable_fa::{SluggableConfig, configure};

configure(SluggableConfig { style: "finglish".into(), max_length: 80, ..Default::default() })?;
```

