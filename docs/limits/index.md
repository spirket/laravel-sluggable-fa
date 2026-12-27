# Limitations of Persian slugs

The limits of Persian slugs, and how the package handles special letters and deleted rows.

## Persian links in other apps

Browsers show Persian links with their letters, but some apps copy them as `%D8%B7...`, with about six characters for each letter. If your links must stay short in messages, use Finglish.

## Special letters

- <span dir="rtl">ؤ</span> becomes <span dir="rtl">و</span>, and <span dir="rtl">أ</span> becomes <span dir="rtl">ا</span>, because people write both forms. <span dir="rtl">آ</span> and <span dir="rtl">ئ</span> don't change.
- In the Persian style, the letters of other alphabets don't change. Latin letters with a mark, such as `é`, are the exception: Laravel's own function writes them plainly in both styles, and in Finglish it converts the other alphabets too. For rare letters, its result can differ a little between the three languages.

## Deleted rows

In PHP, if a model has `SoftDeletes`, its deleted rows keep their slugs. A new row with the same title gets a number.

## Same results in three languages

Go, Rust, and PHP make the same slugs, and their tests use the same titles. The database decides whether two slugs are equal, because collations differ.

