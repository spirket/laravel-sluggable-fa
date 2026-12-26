<?php

namespace Negahi\Sluggable\Tests\Models;

use Illuminate\Database\Eloquent\Model;
use Negahi\Sluggable\HasSlug;
use Negahi\Sluggable\SlugOptions;
use Negahi\Sluggable\Style;

/**
 * @property int $id
 * @property int|null $shop_id
 * @property string $name
 * @property string|null $brand
 * @property string|null $link
 */
class Product extends Model
{
    use HasSlug;

    public $timestamps = false;

    protected $guarded = [];

    public function slugOptions(): SlugOptions
    {
        return new SlugOptions(from: ['name', 'brand'], to: 'link', scope: 'shop_id', onUpdate: true, style: Style::Finglish, maxLength: 20);
    }
}
