<?php

namespace Negahi\Sluggable\Tests;

use Illuminate\Contracts\Debug\ExceptionHandler;
use InvalidArgumentException;
use Negahi\Sluggable\Settings;
use Negahi\Sluggable\Slug;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\Attributes\TestWith;

final class SlugTest extends TestCase
{
    /** The three packages read the same titles, so that they make the same slugs. */
    public function test_reference(): void
    {
        $titles = json_decode((string) file_get_contents(__DIR__.'/../../testdata/slugs.json'), true, flags: JSON_THROW_ON_ERROR);
        $this->assertGreaterThan(40, count($titles));
        foreach ($titles as $title) {
            $this->assertSame($title['persian'], Slug::make($title['text']), $title['text']);
            $this->assertSame($title['finglish'], Slug::finglish($title['text']), $title['text']);
        }
    }

    public function test_the_word_list_is_built(): void
    {
        $words = json_decode((string) file_get_contents(__DIR__.'/../../words.json'), true, flags: JSON_THROW_ON_ERROR);
        $this->assertSame($words, require __DIR__.'/../resources/words.php', 'run composer resources');
    }

    /** @return list<array{list<string>}> */
    public static function sameTitles(): array
    {
        return [
            [['کتاب‌های تاریخی', 'كتاب‌هاي تاريخي', 'کتاب های تاریخی', 'ﻛﺘﺎب‌های تاریخی', 'کـتاب‌های تاریخی']],
            [['خانۀ ما', "خانه\u{654} ما", 'خانه‌ی ما', 'خانه ما']],
            [['سال ۱۴۰۵', 'سال ١٤٠٥', 'سال 1405']],
            [['شهر', 'شَهر', 'شهرِ']],
        ];
    }

    /** @param list<string> $titles */
    #[DataProvider('sameTitles')]
    public function test_titles_that_look_the_same_have_one_slug(array $titles): void
    {
        foreach ($titles as $title) {
            $this->assertSame(Slug::make($titles[0]), Slug::make($title));
            $this->assertSame(Slug::finglish($titles[0]), Slug::finglish($title));
        }
    }

    public function test_letters_stay(): void
    {
        $alphabet = 'آابپتثجچحخدذرزژسشصضطظعغفقکگلمنوهیئ';
        $this->assertSame($alphabet, Slug::make($alphabet));
    }

    public function test_settings(): void
    {
        config(['sluggable-fa.separator' => '_', 'sluggable-fa.persian_digits' => true, 'sluggable-fa.max_length' => 12]);
        $this->assertSame('قیمت_طلا_در', Slug::make('قیمت طلا در 1405'));
        $this->assertSame('طلا_۱۴۰۵', Slug::make('طلا 1405'));
        $this->assertSame('tala_1405', Slug::finglish('طلا ۱۴۰۵'));

        config(['sluggable-fa.style' => 'finglish', 'sluggable-fa.separator' => '-']);
        $this->assertSame('gheymat-tala', Slug::make('قیمت طلا'));
    }

    public function test_long_text(): void
    {
        config(['sluggable-fa.max_length' => 10]);
        $this->assertSame('کتاب-تاریخ', Slug::make('کتاب تاریخ ایران'));
        $this->assertSame('کتاب', Slug::make('کتاب تاریخی ایران'));
        $this->assertSame('abcdefghij', Slug::make('abcdefghijklmnop'));
    }

    public function test_words(): void
    {
        config(['sluggable-fa.words' => ['ديجي‌كالا' => 'DigiKala', 'تهران مال' => 'Tehran Mall', 'طلا' => 'gold']]);
        $this->assertSame('kharid-az-digikala', Slug::finglish('خرید از دیجی کالا'));
        $this->assertSame('tehran-mall', Slug::finglish('تهران مال'));
        $this->assertSame('tehran-gold', Slug::finglish('تهران طلا'));
    }

    /** @param array<string, mixed> $settings */
    #[TestWith([['style' => 'arabic']])]
    #[TestWith([['separator' => '/']])]
    #[TestWith([['max_length' => 3]])]
    #[TestWith([['words' => ['!' => 'x']]])]
    #[TestWith([['words' => ['طلا' => '']]])]
    public function test_bad_settings(array $settings): void
    {
        config(['sluggable-fa' => $settings]);
        $this->expectException(InvalidArgumentException::class);
        Slug::finglish('طلا');
    }

    public function test_settings_from_the_application(): void
    {
        config(['sluggable-fa.separator' => '_']);
        $saved = null;
        Slug::settingsUsing(function () use (&$saved): ?array {
            return $saved;
        });
        $this->assertSame('قیمت_طلا', Slug::make('قیمت طلا'));

        // Each change applies to the next request, and what is empty comes from the configuration.
        $this->app->forgetScopedInstances();
        $saved = ['style' => 'finglish', 'separator' => '', 'max_length' => null];
        $this->assertSame('gheymat_tala', Slug::make('قیمت طلا'));
        $this->app->forgetScopedInstances();
        $saved = ['separator' => '-', 'max_length' => 10, 'persian_digits' => true];
        $this->assertSame(['قیمت-طلا', 'طلا-۱۴۰۵'], [Slug::make('قیمت طلا 1405'), Slug::make('طلا 1405')]);
        $this->app->forgetScopedInstances();
        $saved = ['words' => ['طلا' => 'gold']];
        $this->assertSame('gold', Slug::finglish('طلا'));

        Slug::settingsUsing(null);
        $this->assertSame('tala', Slug::finglish('طلا'));
    }

    public function test_settings_of_the_application_that_are_wrong_leave_the_configuration(): void
    {
        [$saved, $reported] = [null, 0];
        $this->app->make(ExceptionHandler::class)->reportable(function (InvalidArgumentException $e) use (&$reported): bool {
            $reported++;

            return false;
        });
        Slug::settingsUsing(function () use (&$saved): ?array {
            // The function can save a model that has a slug.
            Slug::make('طلا');

            return $saved;
        });
        foreach ([['style' => 'arabic'], ['max_length' => 3], ['words' => ['!' => 'x']]] as $wrong) {
            $this->app->forgetScopedInstances();
            $saved = $wrong + ['separator' => '_'];
            $this->assertSame(['قیمت-طلا', 'قیمت-طلا'], [Slug::make('قیمت طلا'), Slug::make('قیمت طلا')]);
        }
        $this->assertSame(3, $reported);
        $this->app->forgetScopedInstances();
        $saved = ['separator' => '_'];
        $this->assertSame('قیمت_طلا', Slug::make('قیمت طلا'));
    }

    public function test_it_works_outside_laravel(): void
    {
        Settings::use(null);
        $this->assertSame('کتاب', Slug::make('كتاب'));
    }

    /** Every mix of these characters makes a slug that is clean, and whose own slug is itself. */
    public function test_random_text(): void
    {
        $characters = mb_str_split("اآبهیيكو \u{200C}ـ-_/٪؟۱٣7aZéİß\u{653}\u{654}\u{64E}ﻻﻛئءعخنگچ日я😀'\xFF");
        mt_srand(1405);
        for ($i = 0; $i < 5000; $i++) {
            $text = '';
            for ($n = 0; $n < 12; $n++) {
                $text .= $characters[mt_rand(0, count($characters) - 1)];
            }
            foreach ([Slug::make(...), Slug::finglish(...)] as $make) {
                $made = $make($text);
                $this->assertSame($made, $make($made), json_encode($text) ?: bin2hex($text));
                $this->assertDoesNotMatchRegularExpression('/^-|-$|--|[ \/\x{200C}]/u', $made);
            }
            $this->assertMatchesRegularExpression('/^[a-z0-9-]*$/', Slug::finglish($text));
        }
    }
}
