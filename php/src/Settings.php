<?php

namespace Negahi\Sluggable;

use Closure;
use Illuminate\Container\Container;
use Illuminate\Contracts\Debug\ExceptionHandler;
use InvalidArgumentException;

/**
 * The settings of Slug::settingsUsing() and config/sluggable-fa.php, or their defaults outside Laravel.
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

    /** @var (Closure(): (array<string, mixed>|null))|null */
    private static ?Closure $resolver = null;

    private static bool $resolving = false;

    /** The most answers in $resolved. */
    private const KEPT = 16;

    /**
     * The configuration with each of the resolver's last answers, and the settings that they became, or
     * null when they can't be used. The newest is first. One is used again only for an equal answer.
     * There are several, because the tenants of an application take turns.
     *
     * @var list<array{array<string, mixed>, self|null}>
     */
    private static array $resolved = [];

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
        Answers::forget();
    }

    /**
     * Asks the application for the settings in each request and job, so that a change applies without a restart.
     *
     * @param  (Closure(): (array<string, mixed>|null))|null  $resolver
     */
    public static function resolveUsing(?Closure $resolver): void
    {
        [self::$resolver, self::$resolved] = [$resolver, []];
        Answers::forget();
    }

    public static function current(): self
    {
        $config = self::$source === null ? [] : (self::$source)();
        if (self::$current === null || self::$read !== $config) {
            self::$current = self::make($config);
            self::$read = $config;
        }

        // A resolver that saves a model with a slug gets the configuration, and doesn't ask itself again.
        if (self::$resolver === null || self::$resolving) {
            return self::$current;
        }

        $answers = Answers::current();
        if ($answers?->settings !== null) {
            return $answers->settings;
        }
        $settings = self::resolve(self::$resolver, self::$current, $config);
        if ($answers !== null) {
            $answers->settings = $settings;
        }

        return $settings;
    }

    /** @param array<string, mixed> $config */
    private static function make(array $config): self
    {
        $style = $config['style'] ?? Style::Persian;

        return new self(
            $style instanceof Style ? $style : Style::tryFrom((string) $style)
                ?? throw new InvalidArgumentException("The style of the slugs is \"$style\", but SLUG_STYLE can only be persian or finglish."),
            (string) ($config['separator'] ?? '-'),
            (int) ($config['max_length'] ?? 200),
            (bool) ($config['persian_digits'] ?? false),
            (array) ($config['words'] ?? []),
        );
    }

    /**
     * @param  Closure(): (array<string, mixed>|null)  $resolver
     * @param  array<string, mixed>  $config
     */
    private static function resolve(Closure $resolver, self $configured, array $config): self
    {
        self::$resolving = true;
        try {
            $answer = array_filter($resolver() ?? [], static fn (mixed $value): bool => $value !== null && $value !== '');
        } finally {
            self::$resolving = false;
        }
        if ($answer === []) {
            return $configured;
        }

        $asked = [...$config, ...$answer];
        foreach (self::$resolved as [$known, $settings]) {
            if ($known === $asked) {
                return $settings ?? $configured;
            }
        }
        $settings = null;
        try {
            $made = self::make($asked);
            // A word that can't be used fails here, and not in the first slug that has it.
            if (isset($answer['words'])) {
                $made->finglish();
            }
            $settings = $made;
        } catch (InvalidArgumentException $e) {
            self::report($e);
        }
        self::$resolved = [[$asked, $settings], ...array_slice(self::$resolved, 0, self::KEPT - 1)];

        return $settings ?? $configured;
    }

    private static function report(InvalidArgumentException $e): void
    {
        $e = new InvalidArgumentException('The settings of Slug::settingsUsing() can\'t be used, so the ones of the configuration are: '.$e->getMessage(), previous: $e);
        $app = Container::getInstance();
        if ($app->bound(ExceptionHandler::class)) {
            $app->make(ExceptionHandler::class)->report($e);
        } else {
            error_log($e->getMessage());
        }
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
