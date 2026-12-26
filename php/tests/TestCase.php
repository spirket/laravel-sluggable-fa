<?php

namespace Negahi\Sluggable\Tests;

use Negahi\Sluggable\SluggableServiceProvider;
use Orchestra\Testbench\TestCase as Testbench;

abstract class TestCase extends Testbench
{
    protected function getPackageProviders($app): array
    {
        return [SluggableServiceProvider::class];
    }
}
