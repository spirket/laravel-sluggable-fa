---
name: laravel-sluggable-fa
description: Make URL slugs from Persian (Farsi) titles in Laravel Go, Laravel Rust, or Laravel PHP with spirket/laravel-sluggable-fa. Use when a model with Persian text needs a slug, or a slug comes out empty, broken, or in the wrong letters.
---

# Persian slugs

- Don't use Laravel's own slug helper for Persian text. Use `slug.Make` (Go), `laravel_sluggable_fa::slug` (Rust), or `Slug::make` (PHP), and `Finglish`, `finglish`, or `finglish()` for Latin letters.
- Give the slug's column a unique index, for the shop or tenant and the slug together when slugs are unique in a scope.
- Go: the model has `SlugOptions() slug.Options`, and its `Creating` and `Updating` hooks call `slug.Creating(ctx, p)` and `slug.Updating(ctx, p, values)`.
- Rust: declare `#[model(hooks)]`, and call `SlugOptions::new(Self::slug).from(Self::title)` with `.creating(draft)` and `.updating(self, changes)` from `Hooks`.
- PHP: `use Negahi\Sluggable\HasSlug;` and return `new SlugOptions(from: 'title')` from `slugOptions()`.
- Read a page by its link with `slug.Find[Post](ctx, text)`, `Post::slugs().find(&text)`, or `Post::findBySlug($text)`, which accept links typed on an Arabic keyboard.
- A slug stays the same when the title changes. `OnUpdate`, `on_update()`, or `onUpdate: true` changes that and breaks old links, so ask first.
- Finglish guesses the vowels of words that aren't in its list. Add brand and product names to `Words`, `words`, or `'words'` in the settings.
- For settings that an admin changes in a panel, give `slug.SettingsUsing` (Go), `settings_using` (Rust), or `Slug::settingsUsing` (PHP) a function that returns them. In PHP it runs once in a request or a queue job, and can read the database. In Go and Rust it runs for each slug, and reads from memory. The configuration is the fallback.
