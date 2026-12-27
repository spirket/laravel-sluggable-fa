# Configure Laravel Sluggable FA

Choose the style, the separator, and the length of slugs for the whole application.

## Environment variables

The package works without any configuration. To change a default, set its variable in `.env`:

| Variable | Default | Description |
| --- | --- | --- |
| `SLUG_STYLE` | `persian` | The style of the slug: `persian` or `finglish` |
| `SLUG_SEPARATOR` | `-` | The separator between words: `-` or `_` |
| `SLUG_MAX_LENGTH` | `200` | The largest number of characters, including the number at the end |

## Configuration in code

Two settings are only in code: Persian digits, and your own Finglish words. In PHP, first publish the configuration file with `php artisan vendor:publish --tag=sluggable-fa-config`:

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

| Text | Without | With `PersianDigits` |
| --- | --- | --- |
| <span dir="rtl">قیمت طلا در 1405</span> | `قیمت-طلا-در-1405` | `قیمت-طلا-در-۱۴۰۵` |

A Finglish slug always has Latin digits.

## Settings from your database

To let an admin change the settings in a panel, give the package a function that returns them. The settings above are then the fallback:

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

A change applies without a restart of the server, Octane, or a queue worker:

- **PHP:** the package calls the function once in each request and each queue job, when a slug first needs the settings. The function may read the database, which costs one query. A change applies to the next request or job. In a command that never ends, call `app()->forgetScopedInstances()` in the loop.
- **Go and Rust:** the package calls the function for each slug that it makes or finds, so a change applies at once. The function must read the settings from memory, as in the example, and must not make slugs.

A setting that is missing, `null`, an empty string, or a length of 0 comes from the fallback. An empty list of words is a value.

> [!NOTE]
> A change of the settings doesn't change the slugs that are already saved.

## Invalid settings

If a setting is invalid, the application doesn't start, and the error has the name of the setting. A setting is invalid if the style isn't `persian` or `finglish`, the separator isn't `-` or `_`, or the length is less than 10.

If [your function](#panel) returns an invalid setting, the error goes to the log, and the package uses the fallback for all the settings.

## Use outside a Laravel application

In Go and Rust, a program that isn't a Laravel application may set the same settings once, when it starts:

```go
err := slug.Configure(slug.Config{Style: slug.Latin, MaxLength: 80})
```

```rust
use laravel_sluggable_fa::{SluggableConfig, configure};

configure(SluggableConfig { style: "finglish".into(), max_length: 80, ..Default::default() })?;
```

