# نصب Laravel Sluggable FA در PHP، Go یا Rust

پکیج را به برنامه‌ای در Laravel Go، Laravel Rust یا Laravel برای PHP اضافه کنید.

## دریافت پکیج

```sh
go get github.com/spirket/laravel-sluggable-fa
```

```sh
cargo add laravel-sluggable-fa
```

```sh
composer require spirket/laravel-sluggable-fa
```

## معرفی به برنامه

هر برنامه پکیج‌هایش را در یک فایل معرفی می‌کند: `bootstrap/app.go` در Laravel Go و `src/app.rs` در Laravel Rust. در PHP، لاراول خودش پکیج را پیدا می‌کند.

```go
// bootstrap/app.go
package bootstrap

import (
	slug "github.com/spirket/laravel-sluggable-fa"
	laravel "go.laravel.com"
)

func Options() laravel.Options {
	return laravel.Options{
		Packages: []laravel.Package{slug.New()},
		// ...
	}
}
```

```rust
// src/app.rs
use laravel::Application;
use laravel::foundation::ApplicationBuilder;
use laravel_sluggable_fa::SluggableServiceProvider;

pub fn configure() -> ApplicationBuilder {
    Application::configure()
        .with_providers(|providers| {
            providers.add(SluggableServiceProvider);
        })
        // ...
}
```

```php
// لازم نیست چیزی اضافه کنید. لاراول service provider خود پکیج را از composer.json آن می‌خواند:
// Negahi\Sluggable\SluggableServiceProvider
```

تنظیمات صفحه‌های بعد در Go و Rust در همین فایل نوشته می‌شوند و در PHP در `config/sluggable-fa.php`.

## سازگاری

| | |
| --- | --- |
| **Laravel برای PHP** | نسخه‌های ۱۰ تا ۱۳، با PHP 8.1 یا بالاتر |
| **Laravel Go** | 0.5 |
| **Laravel Rust** | 0.5 و 0.6 |
| **پایگاه داده** | SQLite، PostgreSQL و MySQL |

