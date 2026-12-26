# Limits of Persian slugs, and the choices behind them

The limits of the package, and the choices behind them.

## Persian links in other apps

Browsers show Persian links with their letters, but some apps copy them as `%D8%B7...`, which is about six characters for each letter. Choose Finglish when links must stay short in messages.

## Letters

- <span dir="rtl">ؤ</span> becomes <span dir="rtl">و</span>, and <span dir="rtl">أ</span> becomes <span dir="rtl">ا</span>, because people write both. <span dir="rtl">آ</span> and <span dir="rtl">ئ</span> stay.
- Letters of other alphabets stay in the Persian style. In Finglish they follow Laravel's own conversion, which can differ a little between the three languages.

## Deleted rows

In PHP, deleted rows of a model with `SoftDeletes` keep their slugs.

## The same in three languages

Go, Rust, and PHP make the same slugs, and they are tested on the same titles. The database decides whether two slugs are equal, never the code, because collations differ.
