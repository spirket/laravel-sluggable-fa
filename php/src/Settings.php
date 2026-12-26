<?php

namespace Negahi\Sluggable;

use Closure;
use InvalidArgumentException;

/**
 * The settings in config/sluggable-fa.php, or their defaults outside Laravel.
 *
 * @internal
 */
final class Settings
{
    /** @var (Closure(): array<string, mixed>)|null */
    private static ?Closure $source = null;

    /** @var array<string, mixed>|null */
    private static ?array $read = null;

    private static ?self $current = null;

    private static ?Finglish $included = null;

    private ?Finglish $finglish = null;

    /** @param array<string, string> $words */
    private function __construct(
        public readonly Style $style,
        public readonly string $separator,
        public readonly int $maxLength,
        public readonly bool $persianDigits,
        public readonly array $words,
    ) {
        if ($separator !== '-' && $separator !== '_') {
            throw new InvalidArgumentException("The separator of a slug is \"$separator\", but it can only be - or _.");
        }
        if ($maxLength < 10) {
            throw new InvalidArgumentException("The maximum length of a slug is $maxLength, but it must be 10 or more.");
        }
    }

    /** @param (Closure(): array<string, mixed>)|null $source */
    public static function use(?Closure $source): void
    {
        [self::$source, self::$read, self::$current] = [$source, null, null];
    }

    public static function current(): self
    {
        $config = self::$source === null ? [] : (self::$source)();
        if (self::$current === null || self::$read !== $config) {
            $style = $config['style'] ?? Style::Persian;
            self::$current = new self(
                $style instanceof Style ? $style : Style::tryFrom((string) $style)
                    ?? throw new InvalidArgumentException("The style of the slugs is \"$style\", but SLUG_STYLE can only be persian or finglish."),
                (string) ($config['separator'] ?? '-'),
                (int) ($config['max_length'] ?? 200),
                (bool) ($config['persian_digits'] ?? false),
                (array) ($config['words'] ?? []),
            );
            self::$read = $config;
        }

        return self::$current;
    }

    public function with(?Style $style = null, ?string $separator = null, ?int $maxLength = null): self
    {
        $settings = new self($style ?? $this->style, $separator ?? $this->separator, $maxLength ?? $this->maxLength, $this->persianDigits, $this->words);
        $settings->finglish = $this->finglish();

        return $settings;
    }

    public function finglish(): Finglish
    {
        return $this->finglish ??= $this->words === [] ? self::$included ??= new Finglish([]) : new Finglish($this->words);
    }
}
