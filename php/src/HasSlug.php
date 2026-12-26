<?php

namespace Negahi\Sluggable;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;

/**
 * Gives an Eloquent model its slug.
 *
 * @phpstan-require-extends Model
 */
trait HasSlug
{
    abstract public function slugOptions(): SlugOptions;

    public static function bootHasSlug(): void
    {
        static::creating(static function (Model $model): void {
            (new Slugger($model, $model->slugOptions()))->creating(); // @phpstan-ignore method.notFound
        });
        static::updating(static function (Model $model): void {
            (new Slugger($model, $model->slugOptions()))->updating(); // @phpstan-ignore method.notFound
        });
    }

    /**
     * Finds the model with a slug, which can come from a link that was typed on another keyboard.
     *
     * @param  Builder<static>|null  $query  Limits the rows, for a model whose slugs are unique in a scope.
     */
    public static function findBySlug(string $slug, ?Builder $query = null): ?static
    {
        $options = (new static)->slugOptions(); // @phpstan-ignore new.static
        $find = static fn (string $slug): ?static => ($query ?? static::query())->clone()->where($options->to, $slug)->first();
        $clean = Slug::write($slug, $options->settings());

        return $find($slug) ?? ($clean === '' || $clean === $slug ? null : $find($clean));
    }
}
