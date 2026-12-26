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

In Go, add `slug.New()` to `laravel.Options.Packages`. In Rust, add `SluggableServiceProvider` to the application's providers. Laravel for PHP finds the package by itself.

## What it works with

| | |
| --- | --- |
| **Laravel for PHP** | 10 to 13, with PHP 8.1 or newer |
| **Laravel Go** | 0.5 |
| **Laravel Rust** | 0.5 and 0.6 |
| **Databases** | SQLite, PostgreSQL, and MySQL |

