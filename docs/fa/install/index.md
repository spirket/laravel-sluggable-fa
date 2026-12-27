# نصب Laravel Sluggable FA در PHP، Go یا Rust

پکیج را به برنامه‌ای در Laravel برای PHP، Laravel Go یا Laravel Rust اضافه کنید.

## نصب پکیج

پکیج را در برنامه‌ی خود نصب کنید:

```sh
go get github.com/spirket/laravel-sluggable-fa
```

```sh
cargo add laravel-sluggable-fa
```

```sh
composer require spirket/laravel-sluggable-fa
```

## ثبت پکیج

در Go و Rust، پکیج را به فهرست پکیج‌های برنامه در `bootstrap/app.go` یا `src/app.rs` اضافه کنید. در PHP، لاراول خودش پکیج را پیدا می‌کند و کار دیگری لازم نیست:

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
// کاری لازم نیست. لاراول service provider پکیج را از composer.json آن می‌خواند:
// Negahi\Sluggable\SluggableServiceProvider
```

پکیج بدون هیچ [تنظیمی](../settings/) کار می‌کند.

## نسخه‌های پشتیبانی‌شده

| | نسخه |
| --- | --- |
| **Laravel برای PHP** | نسخه‌های ۱۰ تا ۱۳، با PHP 8.1 یا بالاتر |
| **Laravel Go** | 0.5 |
| **Laravel Rust** | 0.5 تا 0.7 |
| **دیتابیس** | SQLite، PostgreSQL و MySQL |

