<?php

namespace Negahi\Sluggable;

use BackedEnum;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Validation\ValidationException;
use InvalidArgumentException;
use Stringable;

/**
 * Makes the slug of one model.
 *
 * @internal
 */
final class Slugger
{
    /** The most digits of a number that numberOf() reads. */
    private const MAX_DIGITS = 9;

    private readonly Settings $settings;

    public function __construct(private readonly Model $model, private readonly SlugOptions $options)
    {
        $this->settings = $options->settings();
    }

    /** A slug that the application set is cleaned, and used in place of the attributes. */
    public function creating(): void
    {
        $this->set($this->unique($this->make($this->text($this->options->to))));
    }

    /**
     * Cleans a slug that the application changed, makes one for a row that has none, and follows the
     * attributes when the options have onUpdate.
     */
    public function updating(): void
    {
        $to = $this->options->to;
        // A model that was read without its slug doesn't know it.
        if (! array_key_exists($to, $this->model->getAttributes())) {
            return;
        }
        $current = $this->text($to);
        $byHand = $this->model->isDirty($to) ? $current : '';
        if ($byHand === '' && $current !== '' && ! ($this->options->onUpdate && $this->model->isDirty($this->options->from))) {
            return;
        }

        $slug = $this->make($byHand);
        $stored = (string) $this->model->getRawOriginal($to);
        if ($byHand === '' && ($stored === $slug || $this->numberOf($stored, $slug) > 0)) {
            $this->set($stored);

            return;
        }
        $this->set($this->unique($slug));
    }

    private function set(string $slug): void
    {
        $this->model->setAttribute($this->options->to, $slug);
    }

    /** Returns the slug of a text, or of the attributes when the text is empty. */
    private function make(string $byHand): string
    {
        $slug = Slug::write($byHand !== '' ? $byHand : implode(' ', array_map($this->text(...), $this->options->from)), $this->settings);
        if ($slug === '') {
            $attribute = $byHand !== '' ? $this->options->to : $this->options->from[0];

            throw ValidationException::withMessages([
                $attribute => 'The '.str_replace('_', ' ', $attribute).' has no letters or digits to make a link of.',
            ]);
        }

        return $slug;
    }

    private function text(string $attribute): string
    {
        $value = $this->model->getAttribute($attribute);

        return match (true) {
            $value === null => '',
            $value instanceof BackedEnum => (string) $value->value,
            is_scalar($value), $value instanceof Stringable => (string) $value,
            default => throw new InvalidArgumentException($this->model::class."::\$$attribute can't be made a slug of, because it is ".get_debug_type($value).'.'),
        };
    }

    /**
     * Returns the slug, with a number after it when another row has it. The database compares the
     * slugs, because its collation can take two different slugs for the same one, as MySQL does
     * with آ and ا.
     */
    private function unique(string $slug): string
    {
        $to = $this->options->to;
        if (! $this->rows()->where($to, $slug)->exists()) {
            return $slug;
        }

        // One query finds the highest number, so that the thousandth row with a title doesn't need
        // a thousand queries. A long slug is shorter before a longer number, so what the slugs start
        // with leaves room for any number.
        $separator = $this->settings->separator;
        $room = $this->settings->maxLength - strlen($separator) - self::MAX_DIGITS;
        $start = mb_strlen($slug, 'UTF-8') > $room ? Slug::shorten($slug, $separator, max($room, 1)) : $slug.$separator;
        $next = 2;
        foreach ($this->rows()->where($to, 'like', $start.'%')->toBase()->pluck($to) as $other) {
            $next = max($next, $this->numberOf((string) $other, $slug) + 1);
        }
        while ($this->rows()->where($to, $candidate = $this->withNumber($slug, $next))->exists()) {
            $next++;
        }

        return $candidate;
    }

    /**
     * Returns the rows that can't share a slug with this one. Deleted rows are among them, because
     * the unique index of the column has them too.
     *
     * @return Builder<Model>
     */
    private function rows(): Builder
    {
        $rows = $this->model->newQueryWithoutScopes();
        if ($this->model->exists) {
            $rows->whereKeyNot($this->model->getKey());
        }
        foreach ($this->options->scope as $column) {
            $rows->where($column, $this->model->getAttributes()[$column] ?? null);
        }

        return $rows;
    }

    /** Returns a text with a number after it, cut to leave room for the number. */
    private function withNumber(string $text, int $number): string
    {
        $end = $this->settings->separator.$number;

        return Slug::shorten($text, $this->settings->separator, $this->settings->maxLength - strlen($end)).$end;
    }

    /** Returns the number with which withNumber() makes a slug of a text, or 0. */
    private function numberOf(string $slug, string $text): int
    {
        if (preg_match('/[1-9]\d{0,'.(self::MAX_DIGITS - 1).'}$/D', $slug, $number) !== 1 || $number[0] === '1') {
            return 0;
        }

        return $this->withNumber($text, (int) $number[0]) === $slug ? (int) $number[0] : 0;
    }
}
