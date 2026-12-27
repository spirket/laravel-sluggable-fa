# Make a slug from Persian text

Make a slug from any text, in the style of your configuration or in Finglish.

## Making a slug

One function makes a slug in the style of your [configuration](../settings/), and another one makes it in Finglish:

```go
slug.Make("كتاب‌هاي تاريخي ۱۴۰۵")    // کتاب-های-تاریخی-1405
slug.Finglish("قیمت طلا در ۱۴۰۵") // gheymat-tala-dar-1405
```

```rust
slug("كتاب‌هاي تاريخي ۱۴۰۵")       // کتاب-های-تاریخی-1405
finglish("قیمت طلا در ۱۴۰۵")     // gheymat-tala-dar-1405
```

```php
Slug::make('كتاب‌هاي تاريخي ۱۴۰۵');    // کتاب-های-تاریخی-1405
Slug::finglish('قیمت طلا در ۱۴۰۵'); // gheymat-tala-dar-1405
```

## Examples

These slugs are from the package:

| Title | Persian style | Finglish style |
| --- | --- | --- |
| <span dir="rtl">آموزش برنامه‌نویسی لاراول</span> | `آموزش-برنامه-نویسی-لاراول` | `amoozesh-barnamenevisi-laravel` |
| <span dir="rtl">قیمت طلا در ۱۴۰۵</span> | `قیمت-طلا-در-1405` | `gheymat-tala-dar-1405` |
| <span dir="rtl">خانۀ ما، شهرِ ما؟</span> | `خانه-ما-شهر-ما` | `khane-ma-shahr-ma` |

Arabic <span dir="rtl">ي</span> and <span dir="rtl">ك</span>, half-spaces, vowel marks, and Persian or Arabic digits don't change a slug.

## More examples

These titles are from the tests that Go, Rust, and PHP share:

| Title | Persian style | Finglish style |
| --- | --- | --- |
| <span dir="rtl">خرید گوشی سامسونگ Galaxy S25</span> | `خرید-گوشی-سامسونگ-galaxy-s25` | `kharid-gooshi-samsung-galaxy-s25` |
| <span dir="rtl">۵۰٪ تخفیف ویژه!</span> | `50-تخفیف-ویژه` | `50-takhfif-vije` |
| <span dir="rtl">می‌روم به خانه</span> | `می-روم-به-خانه` | `mi-rom-be-khane` |
| <span dir="rtl">خانه‌ی ما</span> | `خانه-ما` | `khane-ma` |
| <span dir="rtl">مسئله و پاسخ مؤثر</span> | `مسئله-و-پاسخ-موثر` | `masale-va-pasokh-moaser` |
| <span dir="rtl">Café Straße</span> | `cafe-strasse` | `cafe-strasse` |

## Long titles

A slug has at most 200 characters, unless you change [`SLUG_MAX_LENGTH`](../settings/#environment). The package cuts a longer slug after a whole word. It cuts in the middle of a word only if the first word is longer than the limit.

