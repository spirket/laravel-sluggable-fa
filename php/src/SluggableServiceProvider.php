<?php

namespace Negahi\Sluggable;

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
    }

    public function boot(): void
    {
        if ($this->app->runningInConsole()) {
            $this->publishes([dirname(__DIR__).'/config/sluggable-fa.php' => $this->app->configPath('sluggable-fa.php')], 'sluggable-fa-config');
        }
    }
}
