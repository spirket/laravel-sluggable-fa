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

در Go، `slug.New()` را به `laravel.Options.Packages` اضافه کنید. در Rust، `SluggableServiceProvider` را به providerهای برنامه اضافه کنید. در PHP، لاراول خودش پکیج را پیدا می‌کند.

## سازگاری

| | |
| --- | --- |
| **Laravel برای PHP** | نسخه‌های ۱۰ تا ۱۳، با PHP 8.1 یا بالاتر |
| **Laravel Go** | 0.5 |
| **Laravel Rust** | 0.5 و 0.6 |
| **پایگاه داده** | SQLite، PostgreSQL و MySQL |

