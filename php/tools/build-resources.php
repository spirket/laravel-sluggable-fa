<?php

// Writes words.json as PHP, which opcache keeps in memory: composer resources

$words = json_decode((string) file_get_contents(__DIR__.'/../../words.json'), true, flags: JSON_THROW_ON_ERROR);
$lines = array_map(static fn (string $word, string $latin): string => '    '.var_export($word, true).' => '.var_export($latin, true).",\n", array_keys($words), $words);

file_put_contents(__DIR__.'/../resources/words.php', "<?php\n\n// Built from words.json by composer resources.\nreturn [\n".implode('', $lines)."];\n");
