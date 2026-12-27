# Install Laravel Sluggable FA in PHP, Go, or Rust

Add the package to an application in Laravel Go, Laravel Rust, or Laravel for PHP.

## Get the package

```sh
go get github.com/spirket/laravel-sluggable-fa
```

```sh
cargo add laravel-sluggable-fa
```

```sh
composer require spirket/laravel-sluggable-fa
```

## Register it

An application lists its packages in one file: `bootstrap/app.go` in Laravel Go, and `src/app.rs` in Laravel Rust. Laravel for PHP finds the package by itself.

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
// Nothing to add. Laravel reads the package's own service provider,
// Negahi\Sluggable\SluggableServiceProvider, from its composer.json.
```

The settings of the next pages go into the same file in Go and Rust, and into `config/sluggable-fa.php` in PHP.

## What it works with

| | |
| --- | --- |
| **Laravel for PHP** | 10 to 13, with PHP 8.1 or newer |
| **Laravel Go** | 0.5 |
| **Laravel Rust** | 0.5 and 0.6 |
| **Databases** | SQLite, PostgreSQL, and MySQL |

