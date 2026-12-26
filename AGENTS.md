# laravel-sluggable-fa

Slugs from Persian text for Laravel in Go, Rust, and PHP. One repository has three packages with the same features: a Go module at the root, a Rust crate in `rust/`, and a Composer package in `php/`.

To use the package in an application, read `resources/boost/skills/laravel-sluggable-fa/SKILL.md` instead. This file is for changing the package.

## Layout

| Path | Has |
| --- | --- |
| `letters.go`, `rust/src/letters.rs`, `php/src/Letters.php` | Which characters are the same letter, which disappear, and which split words |
| `finglish.*` | The Finglish word list and the guess for other words |
| `slug.*` | Text to slug |
| `model.*`, `php/src/Slugger.php`, `php/src/HasSlug.php` | Unique slugs for models |
| `words.json`, `testdata/slugs.json`, `LICENSE` | Shared data. `rust/` has a copy of each, and a test compares them. `php/resources/words.php` is built from `words.json` |
| `tools/docs/` | The source of the site: `en.md`, `fa.md`, `build.js`, and `slug.js`, the rules in JavaScript for the box on the first page. The build compares it with `testdata/slugs.json` |
| `docs/` | The site on GitHub Pages. Only `style.css`, `site.js`, `fonts/`, and `images/` are written by hand |

## Checks

```shell
gofmt -l . && go vet ./... && go test ./...
cd rust && cargo fmt --check && cargo clippy --all-targets -- -D warnings && cargo test
composer install && composer test && composer analyse && composer format -- --test
cd tools/docs && npm install && npm run build
```

PostgreSQL and MySQL are tested only when `SLUG_TEST_POSTGRES_URL` and `SLUG_TEST_MYSQL_URL` are set, and `SLUG_TEST_DATABASE_URL` for PHP.

## Rules

- Change Go, Rust, and PHP together. Add a title to `testdata/slugs.json` for each change in the text rules, and copy it to `rust/testdata/`.
- After you change `words.json`, copy it to `rust/` and run `composer resources`.
- A slug's own slug is itself. Links are saved in databases, so a change that gives an old title a new slug belongs in the changelog.
- The database decides whether two slugs are equal, never the code, because collations differ.
- The README is the short guide, and the site is the whole one. Write each change of the guide in `tools/docs/en.md` and `fa.md`, and in `README.md` and `README.fa.md` when it is about something they cover. Never edit a page in `docs/`: edit `tools/docs/` and build.
- `docs/` and `tools/` have a `go.mod` only to keep them out of the module that Go downloads.
- Don't publish, tag, or change a version. The maintainer does that.
