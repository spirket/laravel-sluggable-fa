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
        // a thousand queries.
        $separator = $this->settings->separator;
        $next = 2;
        foreach ($this->rows()->where($to, 'like', $slug.$separator.'%')->toBase()->pluck($to) as $other) {
            $next = max($next, $this->numberOf((string) $other, $slug) + 1);
        }
        for (; ; $next++) {
            $number = $separator.$next;
            $candidate = Slug::shorten($slug, $separator, $this->settings->maxLength - strlen($number)).$number;
            if (! $this->rows()->where($to, $candidate)->exists()) {
                return $candidate;
            }
        }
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

    /** Returns the number after a text in a slug, or 0. */
    private function numberOf(string $slug, string $text): int
    {
        $start = $text.$this->settings->separator;
        if (! str_starts_with($slug, $start) || preg_match('/^[1-9]\d{0,8}$/D', $number = substr($slug, strlen($start))) !== 1 || $number === '1') {
            return 0;
        }

        return (int) $number;
    }
}
