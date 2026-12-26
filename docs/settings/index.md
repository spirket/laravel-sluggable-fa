# Settings of Laravel Sluggable FA

Choose the style, the separator, and the length for the whole application.

## Environment

| Variable | Unless set | |
| --- | --- | --- |
| `SLUG_STYLE` | `persian` | `persian` or `finglish` |
| `SLUG_SEPARATOR` | `-` | `-` or `_` |
| `SLUG_MAX_LENGTH` | `200` | The most characters, with the number |

## In code

Two more are set in code: Persian digits, and your own Finglish words. In Go, use `slug.New(func(cfg *slug.Config) { ... })`. In Rust, use the `SluggableConfig` section. In PHP, use `config/sluggable-fa.php`, which this command publishes:

```sh
php artisan vendor:publish --tag=sluggable-fa-config
```

