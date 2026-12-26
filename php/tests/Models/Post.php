<?php

namespace Negahi\Sluggable\Tests\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Negahi\Sluggable\HasSlug;
use Negahi\Sluggable\SlugOptions;

/**
 * @property int $id
 * @property string $title
 * @property string|null $slug
 */
class Post extends Model
{
    use HasSlug, SoftDeletes;

    public $timestamps = false;

    protected $guarded = [];

    public function slugOptions(): SlugOptions
    {
        return new SlugOptions(from: 'title');
    }
}
