# Install Laravel Sluggable FA in PHP, Go, or Rust

Add the package to an application in Laravel for PHP, Laravel Go, or Laravel Rust.

## Installing the package

Install the package in your application:

```sh
go get github.com/spirket/laravel-sluggable-fa
```

```sh
cargo add laravel-sluggable-fa
```

```sh
composer require spirket/laravel-sluggable-fa
```

## Registering the package

In Go and Rust, add the package to the list of your application, in `bootstrap/app.go` or `src/app.rs`. In PHP, Laravel discovers the package, and nothing else is needed:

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

The package works without any [configuration](../settings/).

## Requirements

| | Supported versions |
| --- | --- |
| **Laravel for PHP** | 10 to 13, with PHP 8.1 or newer |
| **Laravel Go** | 0.5 |
| **Laravel Rust** | 0.5 to 0.7 |
| **Databases** | SQLite, PostgreSQL, and MySQL |

