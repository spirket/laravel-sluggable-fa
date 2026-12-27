<?php

namespace Negahi\Sluggable;

use Closure;
use Illuminate\Support\Str;

/** Makes slugs from Persian text. */
final class Slug
{
    /**
     * Returns the slug of a text, such as "کتاب-های-تاریخی-1405" for "كتاب‌هاي تاريخي ۱۴۰۵", in the
     * style and with the separator and maximum length of the settings. It is empty when the text
     * has no letters or digits.
     */
    public static function make(string $text): string
    {
        return self::write($text, Settings::current());
    }

    /** The same as make() in Latin letters, whatever the settings say, such as "gheymat-tala-dar-1405". */
    public static function finglish(string $text): string
    {
        return self::write($text, Settings::current()->with(style: Style::Finglish));
    }

    /**
     * Asks the application for the settings, such as those that an admin changes in a panel:
     *
     *     Slug::settingsUsing(fn () => Setting::firstWhere('name', 'slugs')?->value);
     *
     * The keys are those of config/sluggable-fa.php, and one that is missing, null, or '' comes
     * from there. The closure runs once in a request or a queue job, when a slug first needs the
     * settings, so it can read the database. A change applies to the next request and job without
     * a restart, in Octane and queue workers too. Settings that can't be
     * used, such as an unknown style, are reported, and those of the configuration are used.
     *
     * @param  (Closure(): (array<string, mixed>|null))|null  $settings
     */
    public static function settingsUsing(?Closure $settings): void
    {
        Settings::resolveUsing($settings);
    }

    /** @internal */
    public static function write(string $text, Settings $settings): string
    {
        $words = self::split($text);
        if ($settings->style === Style::Finglish) {
            $words = $settings->finglish()->write($words);
        }
        $slug = implode($settings->separator, $words);
        if ($settings->style === Style::Persian && $settings->persianDigits) {
            $slug = str_replace(['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'], ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'], $slug);
        }

        return self::shorten($slug, $settings->separator, $settings->maxLength);
    }

    /**
     * Returns the words of a text in lower case, with one character for each letter that has several.
     *
     * @internal
     *
     * @return list<string>
     */
    public static function split(string $text): array
    {
        $text = Letters::fold(mb_scrub($text, 'UTF-8'));
        $text = (string) preg_replace_callback(
            '/[\x{C0}-\x{D6}\x{D8}-\x{F6}\x{F8}-\x{24F}\x{1E00}-\x{1EFF}]+/u',
            static fn (array $latin): string => Str::ascii($latin[0]),
            $text,
        );
        // The ی of خانه‌ی ما is only a sound between two words, which خانۀ ما and خانه ما write in other ways.
        $text = (string) preg_replace('/(?<=ه)\x{200C}ی(?![\p{L}\p{M}\p{N}])/u', ' ', $text);

        return preg_split('/[^\p{L}\p{M}\p{N}]+/u', mb_strtolower($text, 'UTF-8'), -1, PREG_SPLIT_NO_EMPTY) ?: [];
    }

    /**
     * Cuts a text to at most $length characters, after a whole word where it can.
     *
     * @internal
     */
    public static function shorten(string $text, string $separator, int $length): string
    {
        if (mb_strlen($text, 'UTF-8') <= $length) {
            return $text;
        }
        $short = mb_substr($text, 0, $length, 'UTF-8');
        if (str_starts_with(substr($text, strlen($short)), $separator)) {
            return $short;
        }
        $end = strrpos($short, $separator);

        return $end === false || $end === 0 ? $short : substr($short, 0, $end);
    }
}
