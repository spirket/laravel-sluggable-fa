<?php

namespace Negahi\Sluggable;

use Illuminate\Foundation\Http\Events\RequestHandled;
use Illuminate\Support\ServiceProvider;

/** Reads the settings. Laravel finds it by itself. */
final class SluggableServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->mergeConfigFrom(dirname(__DIR__).'/config/sluggable-fa.php', 'sluggable-fa');

        $app = $this->app;
        Settings::use(static fn (): array => (array) $app->make('config')->get('sluggable-fa'));
        Settings::resolveUsing(null);
        $app->scoped(Answers::class);
    }

    public function boot(): void
    {
        // Laravel forgets the answers between the requests of Octane and the jobs of a worker, but not between those of a test.
        $this->app->make('events')->listen(RequestHandled::class, Answers::forget(...));

        if ($this->app->runningInConsole()) {
            $this->publishes([dirname(__DIR__).'/config/sluggable-fa.php' => $this->app->configPath('sluggable-fa.php')], 'sluggable-fa-config');
        }
    }
}
