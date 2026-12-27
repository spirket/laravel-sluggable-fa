<?php

namespace Negahi\Sluggable\Tests;

use Illuminate\Container\Container;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Schema;
use Illuminate\Validation\ValidationException;
use Negahi\Sluggable\Answers;
use Negahi\Sluggable\Settings;
use Negahi\Sluggable\Slug;
use Negahi\Sluggable\Tests\Models\Post;
use Negahi\Sluggable\Tests\Models\Product;

final class ModelsTest extends TestCase
{
    protected function defineEnvironment($app): void
    {
        $url = getenv('SLUG_TEST_DATABASE_URL') ?: null;
        $app['config']->set('database.default', 'slug');
        $app['config']->set('database.connections.slug', $url === null
            ? ['driver' => 'sqlite', 'database' => ':memory:', 'prefix' => '']
            : ['url' => $url, 'driver' => strstr($url, ':', true), 'prefix' => '', 'charset' => str_starts_with($url, 'pgsql') ? 'utf8' : 'utf8mb4']);
    }

    protected function setUp(): void
    {
        parent::setUp();

        Schema::dropIfExists('posts');
        Schema::create('posts', function (Blueprint $table) {
            $table->id();
            $table->string('title');
            $table->string('slug')->unique();
            $table->softDeletes();
        });
        Schema::dropIfExists('products');
        Schema::create('products', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('shop_id')->nullable();
            $table->string('name');
            $table->string('brand')->nullable();
            $table->string('link')->nullable();
            $table->unique(['shop_id', 'link']);
        });
    }

    private static function add(string $title, ?string $slug = null): Post
    {
        return Post::create(['title' => $title, 'slug' => $slug]);
    }

    public function test_creating(): void
    {
        $this->assertSame('کتاب-های-تاریخی', self::add('كتاب‌هاي تاريخي')->slug);
        $this->assertSame('کتاب-های-تاریخی-2', self::add('کتاب‌های تاریخی')->slug);
        $this->assertSame('کتاب-های-تاریخی-3', self::add('کتاب های تاریخی!')->slug);
        $this->assertSame('کتاب-های', self::add('کتاب های')->slug);
        $this->assertSame('قیمت-امروز-طلا', self::add('طلا', 'قيمت امروز/طلا')->slug);
        $this->assertSame('قیمت-امروز-طلا-2', self::add('طلا', 'قیمت-امروز-طلا')->slug);
    }

    public function test_a_title_without_letters_is_a_validation_error(): void
    {
        try {
            self::add('؟!');
            $this->fail('It was saved.');
        } catch (ValidationException $error) {
            $this->assertSame(['title' => ['The title has no letters or digits to make a link of.']], $error->errors());
        }
    }

    public function test_the_collation_of_the_database(): void
    {
        foreach (['آب', 'اب', 'مسئله', 'مسیله', 'آب', 'اب'] as $title) {
            self::add($title);
        }
        $this->assertSame(6, Post::count());
    }

    public function test_many_rows_with_one_title(): void
    {
        for ($number = 1; $number <= 25; $number++) {
            $this->assertSame($number === 1 ? 'طلا' : "طلا-$number", self::add('طلا')->slug);
        }
    }

    public function test_many_rows_with_one_long_title(): void
    {
        $title = str_repeat('قیمت طلا و سکه ', 16);
        for ($number = 1; $number <= 101; $number++) {
            $slug = self::add($title)->slug;
            $this->assertLessThanOrEqual(200, mb_strlen($slug));
            if ($number > 1) {
                $this->assertStringEndsWith("-$number", $slug);
            }
        }

        DB::enableQueryLog();
        self::add($title);
        $this->assertLessThan(20, count(DB::getQueryLog())); // not one for each row
    }

    /** A number that belongs to another title isn't one of the package's. */
    public function test_a_number_in_a_title(): void
    {
        foreach ([
            ['iphone', 'iphone'], ['iphone 15', 'iphone-15'], ['iphone', 'iphone-2'], ['iphone', 'iphone-3'],
            ['طلا', 'طلا'], ['طلا ۲', 'طلا-2'], ['طلا 999999999', 'طلا-999999999'], ['طلا', 'طلا-3'], ['طلا', 'طلا-4'],
        ] as [$title, $slug]) {
            $this->assertSame($slug, self::add($title)->slug);
        }
    }

    /** A title that many others start with must not read them. */
    public function test_a_repeated_title_reads_no_other_slugs(): void
    {
        self::add('گوشی');
        self::add('گوشی سامسونگ');
        DB::enableQueryLog();
        $this->assertSame('گوشی-2', self::add('گوشی')->slug);
        foreach (DB::getQueryLog() as $query) {
            $this->assertStringNotContainsStringIgnoringCase('like', $query['query']);
        }
        $this->assertCount(3, DB::getQueryLog());
    }

    public function test_many_rows_with_persian_digits(): void
    {
        Slug::settingsUsing(static fn (): array => ['persian_digits' => true]);
        for ($number = 1; $number <= 40; $number++) {
            self::add("قسمت $number");
        }
        $this->assertSame('قسمت', self::add('قسمت')->slug);
        DB::enableQueryLog();
        self::add('قسمت');
        $this->assertLessThan(20, count(DB::getQueryLog()));
    }

    public function test_a_deleted_row_keeps_its_slug(): void
    {
        $gold = self::add('طلا');
        $gold->delete();
        $this->assertSame('طلا-2', self::add('طلا')->slug);
        $gold->restore();
        $this->assertSame('طلا', $gold->fresh()?->slug);
    }

    public function test_updating(): void
    {
        self::add('نقره');
        $gold = self::add('طلا');

        $gold->update(['title' => 'سکه']);
        $this->assertSame('طلا', $gold->slug);
        $gold->update(['slug' => 'نقره']);
        $this->assertSame('نقره-2', $gold->slug);
        $gold->update(['slug' => 'سكه بهار']);
        $this->assertSame('سکه-بهار', $gold->slug);
        $gold->update(['slug' => null]);
        $this->assertSame('سکه', $gold->fresh()?->slug);

        $partial = Post::select('id', 'title')->findOrFail($gold->id);
        $partial->update(['title' => 'نقره']);
        $this->assertSame('سکه', $partial->fresh()?->slug);
    }

    public function test_on_update_and_scope(): void
    {
        $create = static fn (?int $shop, string $name, ?string $brand = 'Apple'): Product => Product::create(['shop_id' => $shop, 'name' => $name, 'brand' => $brand]);

        $this->assertSame('gooshi-apple', $create(1, 'گوشی')->link);
        $this->assertSame('gooshi-apple', $create(2, 'گوشی')->link);
        $this->assertSame('gooshi-apple', $create(null, 'گوشی')->link);
        $this->assertSame('gooshi-apple-2', $create(null, 'گوشی')->link);
        $phone = $create(1, 'گوشی');
        $this->assertSame('gooshi-apple-2', $phone->link);

        $phone->update(['name' => 'گوشي']);
        $this->assertSame('gooshi-apple-2', $phone->link);
        $phone->update(['name' => 'ساعت']);
        $this->assertSame('saat-apple', $phone->link);
        $phone->update(['brand' => null]);
        $this->assertSame('saat', $phone->link);
        $phone->update(['name' => 'کیف', 'link' => 'طلا']);
        $this->assertSame('tala', $phone->link);

        // The number of a name isn't the package's, so it goes with the name.
        $year = $create(1, 'گزارش 1404', null);
        $this->assertSame('gazarsh-1404', $year->link);
        $year->update(['name' => 'گزارش']);
        $this->assertSame('gazarsh', $year->link);

        $long = 'abcdefghijklmnopqrstuvwxyz';
        $this->assertSame('abcdefghijklmnopqrst', $create(1, $long, null)->link);
        $this->assertSame('abcdefghijklmnopqr-2', $create(1, $long, null)->link);
        $third = $create(1, $long, null);
        $this->assertSame('abcdefghijklmnopqr-3', $third->link);
        $create(1, $long, null);

        // Its number stays when the new name has the same slug.
        $third->update(['name' => "$long!"]);
        $this->assertSame('abcdefghijklmnopqr-3', $third->link);
    }

    public function test_finding(): void
    {
        $books = self::add('کتاب‌های تاریخی');
        foreach (['کتاب-های-تاریخی', 'كتاب-هاي-تاريخي', 'کتاب‌های-تاریخی'] as $slug) {
            $this->assertSame($books->id, Post::findBySlug($slug)?->id);
        }
        foreach (['طلا', '', '!'] as $slug) {
            $this->assertNull(Post::findBySlug($slug));
        }
        $this->assertNull(Post::findBySlug((string) $books->slug, Post::where('title', 'طلا')));
    }

    public function test_each_request_asks_for_the_settings_once(): void
    {
        $asked = 0;
        Slug::settingsUsing(function () use (&$asked): array {
            return ['separator' => ['_', '-'][$asked++ % 2]];
        });
        Route::get('/posts', static fn (): string => implode(' ', array_map(static fn (): string => Post::create(['title' => 'قیمت طلا'])->slug, [1, 2])));
        $this->get('/posts')->assertSee('قیمت_طلا قیمت_طلا_2');
        $this->get('/posts')->assertSee('قیمت-طلا قیمت-طلا-2');
        $this->assertSame(2, $asked);
    }

    /** Octane gives each request a copy of the application, with its own configuration. */
    public function test_the_configuration_is_the_one_of_the_request(): void
    {
        $first = $this->app;
        $request = clone $first;
        $request->instance('config', clone $first->make('config'));
        $request->make('config')->set('sluggable-fa.style', 'finglish');
        Container::setInstance($request);
        try {
            $this->assertSame('gheymat-tala', Slug::make('قیمت طلا'));
        } finally {
            Container::setInstance($first);
        }
        $this->assertSame('قیمت-طلا', Slug::make('قیمت طلا'));
    }

    public function test_the_settings_of_a_few_tenants_are_read_once(): void
    {
        $tenant = 0;
        Slug::settingsUsing(static function () use (&$tenant): array {
            return ['words' => ['راحت' => "rahat$tenant"]];
        });
        $settings = [];
        foreach ([0, 1, 0, 1] as $tenant) {
            Answers::forget();
            $settings[] = Settings::current();
            $this->assertSame("rahat$tenant", Slug::finglish('راحت'));
        }
        $this->assertSame($settings[0], $settings[2]);
        $this->assertSame($settings[1], $settings[3]);
    }
}
