<?php

namespace Negahi\Sluggable;

/** Describes the slug of a model, which returns it from slugOptions(). */
final class SlugOptions
{
    /** @var list<string> */
    public readonly array $from;

    /** @var list<string> */
    public readonly array $scope;

    /**
     * @param  string|list<string>  $from  The attributes that the slug is made of, in order.
     * @param  string  $to  The column that holds the slug.
     * @param  string|list<string>  $scope  The columns whose rows share the slugs: with "shop_id", two shops can have the same slug.
     * @param  bool  $onUpdate  Whether a new slug is made when the attributes change. Without it a slug stays the same, so that its links keep working.
     * @param  Style|null  $style  Replaces the style of the settings.
     * @param  string|null  $separator  Replaces the separator of the settings.
     * @param  int|null  $maxLength  Replaces the maximum length of the settings.
     */
    public function __construct(
        string|array $from,
        public readonly string $to = 'slug',
        string|array $scope = [],
        public readonly bool $onUpdate = false,
        public readonly ?Style $style = null,
        public readonly ?string $separator = null,
        public readonly ?int $maxLength = null,
    ) {
        $this->from = (array) $from;
        $this->scope = (array) $scope;
    }

    /** @internal */
    public function settings(): Settings
    {
        return Settings::current()->with($this->style, $this->separator, $this->maxLength);
    }
}
