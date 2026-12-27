# Changelog

## Unreleased

- **Faster for repeated long titles:** a new row whose slug is cut at the maximum length ran one query for each row with the same title. It runs four now, however many there are.
- With `OnUpdate`, `on_update`, or `onUpdate`, a long slug keeps its number when the new title gives the same slug.
- **Rust:** works with Laravel Rust 0.7 too, and the marks of scripts such as Hindi and Thai don't split a word any more, as in Go and PHP. New slugs of such titles change.
- **PHP:** a hamza or madda that is written after a stretched line or a vowel mark makes ئ or آ, as in Go and Rust.

## 0.2.0

- `slug.SettingsUsing` in Go, `settings_using` in Rust, and `Slug::settingsUsing` in PHP ask the application for the settings, so a change in an admin panel applies without a restart. The configuration is the fallback. PHP asks once in a request or a queue job, and Go and Rust ask for each slug.

## 0.1.0

The first version, for Laravel Go, Laravel Rust, and Laravel for PHP.
