# Settings of Laravel Sluggable FA

Choose the style, the separator, and the length for the whole application.

## Environment

| Variable | Unless set | |
| --- | --- | --- |
| `SLUG_STYLE` | `persian` | `persian` or `finglish` |
| `SLUG_SEPARATOR` | `-` | `-` or `_` |
| `SLUG_MAX_LENGTH` | `200` | The most characters, with the number |

## In code

Two more are set in code: Persian digits, and your own Finglish words. In PHP, this command makes the file: `php artisan vendor:publish --tag=sluggable-fa-config`.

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

## From a panel

When an admin changes the settings in a panel, give the package a function that returns them. It is optional, and the settings above are the fallback:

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

The package asks the function again and again, so a change applies without a restart of the server, Octane, or a queue worker:

- **PHP:** once in each request and each queue job, when a slug first needs the settings. The function can read the database, which costs one query. A change applies to the next request or job. A command of yours that never ends calls `app()->forgetScopedInstances()` in its loop.
- **Go and Rust:** for each slug that is made or found, so a change applies at once. The function reads what the application keeps in memory, as above, and can't make slugs itself.

Slugs that are already saved stay as they are.

A setting that is missing, `null`, an empty text, or a length of 0 comes from the fallback. An empty list of words is used as it is.

## A wrong setting

The application doesn't start with a setting that can't be used, and the error names it: a style other than `persian` and `finglish`, a separator other than `-` and `_`, or a length under 10. When [your function](#panel) returns such a setting, the error goes to the log, and the fallback replaces the whole answer.

## Outside a Laravel application

A command line program or a script that doesn't install the package can set the same settings once, when it starts:

```go
err := slug.Configure(slug.Config{Style: slug.Latin, MaxLength: 80})
```

```rust
use laravel_sluggable_fa::{SluggableConfig, configure};

configure(SluggableConfig { style: "finglish".into(), max_length: 80, ..Default::default() })?;
```

