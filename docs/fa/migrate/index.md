# مهاجرت از eloquent-sluggable و laravel-persian-slug به Laravel Sluggable FA

مدل‌های خود را از eloquent-sluggable، Laravel Persian Slug یا پکیج Spatie منتقل کنید و لینک‌های فعلی را نگه دارید.

این صفحه برای PHP است. اسلاگ‌های دیتابیس شما تغییر نمی‌کنند، پس هیچ لینکی از کار نمی‌افتد. پکیج فقط برای ردیف جدید یا ردیفی که اسلاگ آن خالی است اسلاگ می‌سازد.

## از pishran/laravel-persian-slug

این پکیج [کنار گذاشته شده است](https://packagist.org/packages/pishran/laravel-persian-slug) و بر پایه‌ی پکیج Spatie کار می‌کند. trait و متد تنظیمات را تغییر دهید:

```php
// قبل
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
// بعد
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

در آن پکیج و پکیج Spatie، با تغییر عنوان اسلاگ هم تغییر می‌کند. در این پکیج اسلاگ ثابت می‌ماند تا لینک‌ها کار کنند. اگر رفتار قبلی را می‌خواهید، `onUpdate: true` را اضافه کنید.

## از cviebrock/eloquent-sluggable

```php
// قبل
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
// بعد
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

در آن پکیج هم با تغییر عنوان، اسلاگ ثابت می‌ماند، مگر آن‌که `onUpdate` مقدار `true` داشته باشد.

## نام جدید گزینه‌ها

| این پکیج | Spatie و Pishran | eloquent-sluggable |
| --- | --- | --- |
| `from: 'title'` | `generateSlugsFrom('title')` | `'source' => 'title'` |
| `to: 'slug'` | `saveSlugsTo('slug')` | کلید آرایه |
| `onUpdate: true` | پیش‌فرض است و `doNotGenerateSlugsOnUpdate()` آن را خاموش می‌کند | `'onUpdate' => true` |
| `separator: '_'` | `usingSeparator('_')` | `'separator' => '_'` |
| `maxLength: 50` | `slugsShouldBeNoLongerThan(50)` | `'maxLength' => 50` |
| `scope: 'shop_id'` | `extraScope(...)` | `scopeWithUniqueSlugConstraints(...)` |
| `Slug::make('...')` | ندارد | `SlugService::createSlug(...)` که تکراری بودن اسلاگ را هم بررسی می‌کند |

پکیج Laravel Sluggable FA همیشه اسلاگ یکتا می‌سازد و اولین عنوان تکراری `-2` می‌گیرد. فهرست کلمه‌های رزروشده، ساخت اسلاگ از ستون‌های یک رابطه و اسلاگ جدا برای هر زبانِ مدل‌های چندزبانه را ندارد. اگر به یکی از این‌ها نیاز دارید، برای آن مدل پکیج فعلی را نگه دارید.

## ساخت دوباره‌ی اسلاگ‌های قبلی

این کار فقط زمانی لازم است که می‌خواهید ردیف‌های قبلی هم شکل جدید را داشته باشند. برای مثال، `Str::slug()` خود لاراول از «قیمت طلا» اسلاگ `kymt-tla` می‌سازد و این پکیج `قیمت-طلا` یا در حالت فینگلیش `gheymat-tala`. اسلاگ جدید یعنی لینک جدید، پس اگر موتورهای جست‌وجو یا کاربران لینک قبلی را دارند، آن را به لینک جدید ریدایرکت کنید:

```php
Post::query()->lazyById()->each(function (Post $post) {
    $old = $post->slug;
    $post->update(['slug' => '']);
    // مقدار $old و $post->slug را برای ریدایرکت‌ها ذخیره کنید.
});
```

