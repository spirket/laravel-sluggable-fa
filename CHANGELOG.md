# Changelog

## 1.0.0

The first stable version. From now on, only a new major version can break your code. Nothing else changed since 0.2.2, and your slugs stay the same.

## 0.2.2

- **Fast for repeated titles in big tables:** a title that another row had read the whole table in Go and on PostgreSQL, and loaded every slug that starts with it. In a table with millions of rows that took seconds, and in PHP it could run out of memory. Now the unique index answers each query: two for the first repeat, and about 35 for 100,000 rows with one title.
- **A number in a title isn't the package's number:** a second «iphone» beside «iphone 15» becomes `iphone-2`, and not `iphone-16`. With `OnUpdate`, `on_update`, or `onUpdate`, «گزارش 1404» that becomes «گزارش» gets `گزارش`, and doesn't keep `گزارش-1404`.
- The number is the first free one that the package finds, so a new row can get the number of a deleted one. Slugs that are saved don't change.
- **With `persian_digits` on MySQL and MariaDB,** a title after a long numbered series ran one query for each number.
- The settings of the last 16 different answers of `SettingsUsing`, `settings_using`, or `settingsUsing` are ready to use again, so an application with several tenants doesn't read the list of words for each slug or request.
- **Rust:** letters such as `Ə` stay letters. They became marks such as `@` in a slug.
- **PHP:** with Octane, a change of `config('sluggable-fa')` inside a request works.
- The guide shows [how to try again](https://spirket.github.io/laravel-sluggable-fa/models/#race) when two requests save one title at the same moment.

## 0.2.1

- **Faster for repeated long titles:** a new row whose slug is cut at the maximum length ran one query for each row with the same title. It runs four now, however many there are.
- With `OnUpdate`, `on_update`, or `onUpdate`, a long slug keeps its number when the new title gives the same slug.
- **Rust:** works with Laravel Rust 0.7 too, and the marks of scripts such as Hindi and Thai don't split a word any more, as in Go and PHP. New slugs of such titles change.
- **PHP:** a hamza or madda that is written after a stretched line or a vowel mark makes ئ or آ, as in Go and Rust.

## 0.2.0

- `slug.SettingsUsing` in Go, `settings_using` in Rust, and `Slug::settingsUsing` in PHP ask the application for the settings, so a change in an admin panel applies without a restart. The configuration is the fallback. PHP asks once in a request or a queue job, and Go and Rust ask for each slug.

## 0.1.0

The first version, for Laravel Go, Laravel Rust, and Laravel for PHP.
