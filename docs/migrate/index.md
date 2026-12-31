# Migrate to Laravel Sluggable FA from eloquent-sluggable or Persian Slug

Move your models from eloquent-sluggable, Laravel Persian Slug, or Spatie's package, and keep the links that you already have.

This page is for PHP. The slugs in your database stay as they are, so no link breaks. The package makes a slug only for a new row, or for a row whose slug is empty.

## From pishran/laravel-persian-slug

This package is [abandoned](https://packagist.org/packages/pishran/laravel-persian-slug), and is built on Spatie's one. Change the trait, and the method that has the options:

```php
// Before
use Pishran\LaravelPersianSlug\HasPersianSlug;
use Spatie\Sluggable\SlugOptions;

class Post extends Model
{
    use HasPersianSlug;

    public function getSlugOptions(): SlugOptions
    {
        return SlugOptions::create()
            ->generateSlugsFrom('title')
            ->saveSlugsTo('slug');
    }
}
```

```php
// After
use Negahi\Sluggable\HasSlug;
use Negahi\Sluggable\SlugOptions;

class Post extends Model
{
    use HasSlug;

    public function slugOptions(): SlugOptions
    {
        return new SlugOptions(from: 'title', to: 'slug');
    }
}
```

With that package and Spatie's, a slug changes when its title changes. Here it stays, so that links keep working. If you want the old behavior, add `onUpdate: true`.

## From cviebrock/eloquent-sluggable

```php
// Before
use Cviebrock\EloquentSluggable\Sluggable;

class Post extends Model
{
    use Sluggable;

    public function sluggable(): array
    {
        return ['slug' => ['source' => 'title']];
    }
}
```

```php
// After
use Negahi\Sluggable\HasSlug;
use Negahi\Sluggable\SlugOptions;

class Post extends Model
{
    use HasSlug;

    public function slugOptions(): SlugOptions
    {
        return new SlugOptions(from: 'title', to: 'slug');
    }
}
```

In this package too, a slug stays when the title changes, unless `onUpdate` is `true`.

## The options with new names

| Here | Spatie and Pishran | eloquent-sluggable |
| --- | --- | --- |
| `from: 'title'` | `generateSlugsFrom('title')` | `'source' => 'title'` |
| `to: 'slug'` | `saveSlugsTo('slug')` | The key of the array |
| `onUpdate: true` | The default. `doNotGenerateSlugsOnUpdate()` turns it off | `'onUpdate' => true` |
| `separator: '_'` | `usingSeparator('_')` | `'separator' => '_'` |
| `maxLength: 50` | `slugsShouldBeNoLongerThan(50)` | `'maxLength' => 50` |
| `scope: 'shop_id'` | `extraScope(...)` | `scopeWithUniqueSlugConstraints(...)` |
| `Slug::make('...')` | None | `SlugService::createSlug(...)`, which also looks for a repeated slug |

Laravel Sluggable FA always makes unique slugs, and the first repeated title gets `-2`. It doesn't have a list of reserved words, a slug from the columns of a relation, or a slug for each language of a translated model. If you need one of these, stay with your package for that model.

## Making the old slugs again

You need this only if you want the old rows to have the new form too. For example, Laravel's own `Str::slug()` makes `kymt-tla` from <span dir="rtl">قیمت طلا</span>, and this package makes `قیمت-طلا`, or `gheymat-tala` in Finglish. A new slug is a new link, so redirect the old one if search engines or people already have it:

```php
Post::query()->lazyById()->each(function (Post $post) {
    $old = $post->slug;
    $post->update(['slug' => '']);
    // Save $old and $post->slug for your redirects.
});
```

