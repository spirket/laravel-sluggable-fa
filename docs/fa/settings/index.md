# تنظیمات Laravel Sluggable FA

سبک، جداکننده و طول اسلاگ را برای کل برنامه انتخاب کنید.

## متغیرهای محیطی

| متغیر | پیش‌فرض | |
| --- | --- | --- |
| `SLUG_STYLE` | `persian` | `persian` یا `finglish` |
| `SLUG_SEPARATOR` | `-` | `-` یا `_` |
| `SLUG_MAX_LENGTH` | `200` | بیشترین تعداد حرف، همراه با شماره |

## در کد

دو تنظیم دیگر در کد هستند: رقم فارسی و کلمه‌های فینگلیش خودتان. در Go با `slug.New(func(cfg *slug.Config) { ... })`، در Rust با بخش `SluggableConfig` و در PHP با فایل `config/sluggable-fa.php` که این دستور آن را می‌سازد:

```sh
php artisan vendor:publish --tag=sluggable-fa-config
```

