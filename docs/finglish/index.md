# Finglish slugs from Persian text

Finglish slugs are short in messages. Only the words in the list are sure to be right.

## How sure it is

Persian doesn't write its short vowels, so no program can spell every word correctly. Words in [words.json](https://github.com/spirket/laravel-sluggable-fa/blob/main/words.json), about 250 common ones, are right. The others are a guess: <span dir="rtl">راحت</span> becomes `raht`.

## Your own words

Add the names that matter to you, such as brands. A key can have several words:

```go
slug.New(func(cfg *slug.Config) {
	cfg.Words = map[string]string{"دیجی‌کالا": "digikala", "راحت": "rahat"}
})
```

A new word changes only the slugs that are made after it.

