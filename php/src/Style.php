<?php

namespace Negahi\Sluggable;

/** The alphabet that a slug is written in. */
enum Style: string
{
    /** Keeps the Persian letters: قیمت-طلا. */
    case Persian = 'persian';

    /** Writes the Persian words in Latin letters: gheymat-tala. */
    case Finglish = 'finglish';
}
