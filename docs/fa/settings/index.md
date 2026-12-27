# تنظیمات Laravel Sluggable FA

سبک، جداکننده و طول اسلاگ را برای کل برنامه انتخاب کنید.

## متغیرهای محیطی

پکیج بدون هیچ تنظیمی کار می‌کند. برای تغییر مقدارهای پیش‌فرض، این متغیرها را در `.env` بنویسید:

| متغیر | پیش‌فرض | توضیح |
| --- | --- | --- |
| `SLUG_STYLE` | `persian` | سبک اسلاگ: `persian` یا `finglish` |
| `SLUG_SEPARATOR` | `-` | جداکننده‌ی کلمه‌ها: `-` یا `_` |
| `SLUG_MAX_LENGTH` | `200` | بیشترین تعداد کاراکتر، همراه با شماره‌ی پایان اسلاگ |

## تنظیمات در کد

دو تنظیم فقط در کد هستند: رقم فارسی و کلمه‌های فینگلیش خودتان. در PHP، ابتدا فایل تنظیمات را با `php artisan vendor:publish --tag=sluggable-fa-config` منتشر کنید:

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

## تنظیمات در دیتابیس

برای اینکه مدیر سایت تنظیمات را از پنل تغییر دهد، تابعی به پکیج بدهید که آن‌ها را برگرداند. تنظیمات بالا در این حالت مقدارهای جایگزین هستند:

```go
// تنظیمات ذخیره‌شده در پنل. برنامه آن را هنگام شروع و پس از هر تغییر پر می‌کند.
var saved atomic.Pointer[slug.Config]

slug.SettingsUsing(func(cfg *slug.Config) {
	if panel := saved.Load(); panel != nil {
		cfg.Style = panel.Style
		cfg.Words = panel.Words
	}
})
```

```rust
use std::collections::BTreeMap;
use std::sync::RwLock;
use laravel_sluggable_fa::settings_using;

/// تنظیمات ذخیره‌شده در پنل. برنامه آن را هنگام شروع و پس از هر تغییر پر می‌کند.
static SAVED: RwLock<Option<(String, BTreeMap<String, String>)>> = RwLock::new(None);

settings_using(|config| {
    if let Some((style, words)) = &*SAVED.read().unwrap() {
        config.style = style.clone();
        config.words = words.clone();
    }
});
```

```php
// در متد boot() از app/Providers/AppServiceProvider.php. مدل Setting از خودتان است و مقدار آن آرایه‌ای با کلیدهای config/sluggable-fa.php است:
// Setting::create(['name' => 'slugs', 'value' => ['style' => 'finglish', 'words' => ['راحت' => 'rahat']]]);
use App\Models\Setting;
use Negahi\Sluggable\Slug;

Slug::settingsUsing(fn () => Setting::firstWhere('name', 'slugs')?->value);
```

هر تغییری بدون راه‌اندازی دوباره‌ی سرور، Octane یا queue worker اعمال می‌شود:

- **PHP:** پکیج تابع را در هر درخواست و هر job یک بار، هنگام نیاز اولین اسلاگ، فراخوانی می‌کند. تابع می‌تواند از دیتابیس بخواند که یک کوئری هزینه دارد. تغییر از درخواست یا job بعدی اعمال می‌شود. در دستوری که هیچ‌وقت تمام نمی‌شود، `app()->forgetScopedInstances()` را در حلقه‌ی آن فراخوانی کنید.
- **Go و Rust:** پکیج تابع را برای هر اسلاگی که می‌سازد یا پیدا می‌کند فراخوانی می‌کند و تغییر بلافاصله اعمال می‌شود. تابع باید تنظیمات را مانند مثال بالا از حافظه بخواند و نباید اسلاگ بسازد.

تنظیمی که نوشته نشده، `null`، رشته‌ی خالی یا طول ۰ است، از مقدار جایگزین خوانده می‌شود. فهرست خالی کلمه‌ها خودش یک مقدار است.

> [!NOTE]
> تغییر تنظیمات، اسلاگ‌های ذخیره‌شده را تغییر نمی‌دهد.

## تنظیمات نامعتبر

اگر تنظیمی معتبر نباشد، برنامه اجرا نمی‌شود و خطا نام آن تنظیم را دارد. سبکی به جز `persian` و `finglish`، جداکننده‌ای به جز `-` و `_` و طول کمتر از ۱۰ معتبر نیستند.

اگر [تابع شما](#panel) تنظیم نامعتبری برگرداند، خطا در لاگ می‌آید و پکیج برای همه‌ی تنظیمات از مقدارهای جایگزین استفاده می‌کند.

## استفاده بیرون از لاراول

در Go و Rust، برنامه‌ای که با لاراول نوشته نشده است می‌تواند همین تنظیمات را یک بار، هنگام شروع، تعیین کند:

```go
err := slug.Configure(slug.Config{Style: slug.Latin, MaxLength: 80})
```

```rust
use laravel_sluggable_fa::{SluggableConfig, configure};

configure(SluggableConfig { style: "finglish".into(), max_length: 80, ..Default::default() })?;
```

