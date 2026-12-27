# Changelog

## Unreleased

- `slug.SettingsUsing` in Go, `settings_using` in Rust, and `Slug::settingsUsing` in PHP ask the application for the settings, so a change in an admin panel applies without a restart. The configuration is the fallback. PHP asks once in a request or a queue job, and Go and Rust ask for each slug.

## 0.1.0

The first version, for Laravel Go, Laravel Rust, and Laravel for PHP.
