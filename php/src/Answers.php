<?php

namespace Negahi\Sluggable;

use Illuminate\Container\Container;

/**
 * What the application answered in this request or job. Laravel forgets it at the end, in Octane and
 * queue workers too, so the next one asks again.
 *
 * @internal
 */
final class Answers
{
    public ?Settings $settings = null;

    /** Outside Laravel there is no request, so nothing is kept. */
    public static function current(): ?self
    {
        $app = Container::getInstance();

        return $app->bound(self::class) ? $app->make(self::class) : null;
    }

    public static function forget(): void
    {
        if (($answers = self::current()) !== null) {
            $answers->settings = null;
        }
    }
}
