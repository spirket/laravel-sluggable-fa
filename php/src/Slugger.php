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
        // گزارش-1404 has a number after گزارش too, but from its own title.
        if ($byHand === '' && ($stored === $slug || ($this->isNumbered($stored, $slug) && $this->madeOfStored() === $slug))) {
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
        $slug = $byHand !== '' ? Slug::write($byHand, $this->settings) : $this->madeOf($this->model);
        if ($slug === '') {
            $attribute = $byHand !== '' ? $this->options->to : $this->options->from[0];

            throw ValidationException::withMessages([
                $attribute => 'The '.str_replace('_', ' ', $attribute).' has no letters or digits to make a link of.',
            ]);
        }

        return $slug;
    }

    /** Returns the slug of a model's attributes, without a number. */
    private function madeOf(Model $model): string
    {
        return Slug::write(implode(' ', array_map(fn (string $attribute): string => $this->text($attribute, $model), $this->options->from)), $this->settings);
    }

    /** The same for the attributes that the database has, before this update. */
    private function madeOfStored(): string
    {
        return $this->madeOf($this->model->newInstance([], true)->setRawAttributes($this->model->getRawOriginal()));
    }

    private function text(string $attribute, ?Model $model = null): string
    {
        $value = ($model ?? $this->model)->getAttribute($attribute);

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

        // Doubling the number until one is free, and then halving the distance to the last one that
        // is taken, needs about 30 queries for 100,000 rows with one title. The unique index answers
        // each of them, which it can't do for a LIKE in every collation.
        $taken = fn (int $number): bool => $this->rows()->where($to, $this->withNumber($slug, $number))->exists();
        [$last, $free] = [1, 2];
        while ($taken($free)) {
            [$last, $free] = [$free, $free * 2];
        }
        while ($free - $last > 1) {
            $middle = intdiv($last + $free, 2);
            $taken($middle) ? $last = $middle : $free = $middle;
        }

        return $this->withNumber($slug, $free);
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

    /** Returns whether withNumber() makes a slug of a text. */
    private function isNumbered(string $slug, string $text): bool
    {
        return preg_match('/[1-9]\d*$/D', $slug, $number) === 1 && $number[0] !== '1' && $this->withNumber($text, (int) $number[0]) === $slug;
    }
}
