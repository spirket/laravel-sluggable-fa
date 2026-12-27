# Upgrade Laravel Sluggable FA

The changes that your application needs for each new version.

The [changelog](https://github.com/spirket/laravel-sluggable-fa/blob/main/CHANGELOG.md) has every change. No version until now needs a change in your code.

## Upgrading to 0.2.1

New slugs can be different in two cases. Slugs that are already saved don't change.

- **Rust:** the marks of scripts such as Hindi and Thai no longer split a word, as in Go and PHP.
- **PHP:** a hamza or a madda after a stretched line or a vowel mark makes <span dir="rtl">ئ</span> or <span dir="rtl">آ</span>, as in Go and Rust.
