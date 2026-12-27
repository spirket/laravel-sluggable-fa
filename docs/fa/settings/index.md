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

## از پنل

اگر مدیر تنظیمات را در پنل عوض می‌کند، تابعی به پکیج بدهید که آن‌ها را برگرداند. این کار اختیاری است و تنظیمات بالا جایگزین آن هستند:

```go
// What the panel saved. The application fills it when it starts, and after each change.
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

/// What the panel saved. The application fills it when it starts, and after each change.
static SAVED: RwLock<Option<(String, BTreeMap<String, String>)>> = RwLock::new(None);

settings_using(|config| {
    if let Some((style, words)) = &*SAVED.read().unwrap() {
        config.style = style.clone();
        config.words = words.clone();
    }
});
```

```php
// app/Providers/AppServiceProvider.php, in boot(). Setting is your own model, whose value is an array with the keys of config/sluggable-fa.php:
// Setting::create(['name' => 'slugs', 'value' => ['style' => 'finglish', 'words' => ['راحت' => 'rahat']]]);
use App\Models\Setting;
use Negahi\Sluggable\Slug;

Slug::settingsUsing(fn () => Setting::firstWhere('name', 'slugs')?->value);
```

پکیج این تابع را بارها صدا می‌زند، پس تغییر بدون راه‌اندازی دوباره‌ی سرور، Octane یا queue worker اثر می‌کند:

- **PHP:** در هر درخواست و هر job یک بار، وقتی اولین اسلاگ به تنظیمات نیاز دارد. تابع می‌تواند از پایگاه داده بخواند، که یک query هزینه دارد. تغییر از درخواست یا job بعدی اثر می‌کند. اگر دستوری از خودتان دارید که هیچ‌وقت تمام نمی‌شود، در حلقه‌ی آن `app()->forgetScopedInstances()` را صدا بزنید.
- **Go و Rust:** برای هر اسلاگی که ساخته یا پیدا می‌شود، پس تغییر همان لحظه اثر می‌کند. تابع آنچه را برنامه در حافظه دارد می‌خواند، مثل نمونه‌ی بالا، و خودش نمی‌تواند اسلاگ بسازد.

اسلاگ‌هایی که ذخیره شده‌اند همان‌طور می‌مانند.

تنظیمی که نباشد، `null` باشد، متن خالی باشد یا طول ۰ باشد از تنظیمات جایگزین می‌آید. فهرست خالی کلمه‌ها همان‌طور که هست استفاده می‌شود.

## تنظیم اشتباه

برنامه با تنظیمی که قابل استفاده نیست بالا نمی‌آید و خطا نام آن را می‌گوید: سبکی جز `persian` و `finglish`، جداکننده‌ای جز `-` و `_`، یا طول کمتر از ۱۰. اگر [تابع شما](#panel) چنین تنظیمی برگرداند، خطا در log نوشته می‌شود و تنظیمات جایگزین به جای کل جواب می‌آید.

## بیرون از برنامه‌ی لاراول

یک برنامه‌ی خط فرمان یا اسکریپت که پکیج را نصب نمی‌کند می‌تواند همین تنظیمات را یک بار، هنگام شروع، بدهد:

```go
err := slug.Configure(slug.Config{Style: slug.Latin, MaxLength: 80})
```

```rust
use laravel_sluggable_fa::{SluggableConfig, configure};

configure(SluggableConfig { style: "finglish".into(), max_length: 80, ..Default::default() })?;
```

