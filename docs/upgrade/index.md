# Upgrade Laravel Sluggable FA

See how Laravel Sluggable FA updates affect newly generated URLs and the numbering of repeated titles.

The [changelog](https://github.com/spirket/laravel-sluggable-fa/blob/main/CHANGELOG.md) has every change. No version until now needs a change in your code.

## Upgrading to 0.2.2

Slugs that are already saved don't change. New slugs can be different in these cases:

- The number of a repeated title is the first free one that the package finds, and not always one more than the highest. A second `iphone` beside `iphone-15` becomes `iphone-2`, and the number of a deleted row can be used again.
- With `OnUpdate`, a number that is part of the old title goes with it: <span dir="rtl">گزارش 1404</span> that becomes <span dir="rtl">گزارش</span> gets the slug `گزارش`.
- **Rust:** letters such as `Ə` stay letters. They became marks such as `@` before.

## Upgrading to 0.2.1

New slugs can be different in two cases. Slugs that are already saved don't change.

- **Rust:** the marks of scripts such as Hindi and Thai no longer split a word, as in Go and PHP.
- **PHP:** a hamza or a madda after a stretched line or a vowel mark makes <span dir="rtl">ئ</span> or <span dir="rtl">آ</span>, as in Go and Rust.
