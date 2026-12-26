<?php

return [

    // The alphabet of the slugs: persian keeps the Persian letters, and finglish writes them in Latin.
    'style' => env('SLUG_STYLE', 'persian'),

    // What goes between the words: - or _.
    'separator' => env('SLUG_SEPARATOR', '-'),

    // The most characters that a slug can have, with its number.
    'max_length' => (int) env('SLUG_MAX_LENGTH', 200),

    // Whether a Persian slug has ۱۴۰۵ where 1405 is usual.
    'persian_digits' => false,

    // Finglish spellings to add to the included ones, or to change, such as 'دیجی‌کالا' => 'digikala'.
    'words' => [],

];
