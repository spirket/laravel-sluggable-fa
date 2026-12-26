<?php

namespace Negahi\Sluggable;

use Illuminate\Support\Str;
use InvalidArgumentException;

/**
 * Writes Persian words in Latin letters.
 *
 * @internal
 */
final class Finglish
{
    /** The letters that are always written the same way. */
    private const CONSONANTS = [
        'ب' => 'b', 'پ' => 'p', 'ت' => 't', 'ث' => 's', 'ج' => 'j', 'چ' => 'ch', 'ح' => 'h', 'خ' => 'kh',
        'د' => 'd', 'ذ' => 'z', 'ر' => 'r', 'ز' => 'z', 'ژ' => 'zh', 'س' => 's', 'ش' => 'sh', 'ص' => 's',
        'ض' => 'z', 'ط' => 't', 'ظ' => 'z', 'غ' => 'gh', 'ف' => 'f', 'ق' => 'gh', 'ک' => 'k', 'گ' => 'g',
        'ل' => 'l', 'م' => 'm', 'ن' => 'n', 'ه' => 'h', 'ڤ' => 'v', 'ڕ' => 'r', 'ڵ' => 'l', 'ٹ' => 't',
        'ڈ' => 'd', 'ڑ' => 'r', 'ں' => 'n',
    ];

    private const LONG_VOWELS = ['ا', 'آ', 'و'];

    /** @var array<string, string> Words by one word or a few, with a space between them. */
    private array $latin;

    /** The number of words in the longest key. */
    private int $longest = 1;

    /** @param array<string, string> $changes */
    public function __construct(array $changes)
    {
        $this->latin = [];
        foreach ([require dirname(__DIR__).'/resources/words.php', $changes] as $words) {
            foreach ($words as $word => $latin) {
                [$key, $value] = [Slug::split((string) $word), Slug::split((string) $latin)];
                if ($key === [] || $value === []) {
                    throw new InvalidArgumentException("The word \"$word\" can't be written as \"$latin\": both need a letter or a digit.");
                }
                $this->latin[implode(' ', $key)] = implode(' ', $value);
                $this->longest = max($this->longest, count($key));
            }
        }
    }

    /**
     * @param  list<string>  $words
     * @return list<string>
     */
    public function write(array $words): array
    {
        $out = [];
        for ($i = 0, $count = count($words); $i < $count;) {
            for ($n = min($this->longest, $count - $i); $n > 0; $n--) {
                $known = $this->latin[implode(' ', array_slice($words, $i, $n))] ?? null;
                if ($known !== null) {
                    array_push($out, ...explode(' ', $known));
                    $i += $n;

                    continue 2;
                }
            }
            $word = $this->word($words[$i++]);
            if ($word !== '') {
                $out[] = $word;
            }
        }

        return $out;
    }

    /** Writes a word that isn't in the list, which can have digits and Latin letters next to the Persian ones. */
    private function word(string $word): string
    {
        $out = '';
        preg_match_all('/[\x{600}-\x{6FF}]+|[^\x{600}-\x{6FF}]+/u', $word, $parts);
        foreach ($parts[0] as $part) {
            if (preg_match('/^[\x{600}-\x{6FF}]/u', $part) !== 1) {
                $out .= Str::ascii($part);

                continue;
            }
            $known = $this->latin[$part] ?? ' ';
            $out .= str_contains($known, ' ') ? self::romanize($part) : $known;
        }

        return (string) preg_replace('/[^a-z0-9]+/', '', strtolower($out));
    }

    /**
     * Persian leaves its short vowels out, so this guesses them: it puts an "a" where three
     * consonants would meet, or two at the start. The word list has the words that this gets wrong.
     */
    private static function romanize(string $word): string
    {
        $letters = mb_str_split($word, 1, 'UTF-8');
        $count = count($letters);
        $out = '';
        $run = 0; // consonants since the last vowel
        $hasVowel = false;

        for ($i = 0; $i < $count; $i++) {
            $letter = $letters[$i];
            [$before, $after] = [$letters[$i - 1] ?? null, $letters[$i + 1] ?? null];
            [$afterVowel, $beforeVowel] = [in_array($before, self::LONG_VOWELS, true), in_array($after, self::LONG_VOWELS, true)];
            [$vowel, $consonant] = [null, null];

            switch ($letter) {
                case 'ا':
                case 'آ':
                    $vowel = 'a';
                    if ($letter === 'ا' && $before === null && $count > 2 && ($after === 'ی' || $after === 'و')) { // ایران and اوج
                        $vowel = $after === 'ی' ? 'i' : 'o';
                        $i++;
                    }
                    break;
                case 'و':
                    if ($before === 'خ' && $after === 'ا') { // خواب
                        break;
                    }
                    if ($before === null || $afterVowel || $beforeVowel || $before === 'ی') {
                        $consonant = 'v';
                    } else {
                        $vowel = 'o';
                    }
                    break;
                case 'ۆ':
                    $vowel = 'o';
                    break;
                case 'ی':
                    if ($before === null || $afterVowel || $after === 'ا') {
                        $consonant = 'y';
                    } else {
                        $vowel = 'i';
                    }
                    break;
                case 'ه':
                    if ($after === null && $run > 0) { // خانه, but not راه
                        $vowel = 'e';
                    } else {
                        $consonant = 'h';
                    }
                    break;
                case 'ع':
                    $vowel = $after === null || $beforeVowel || $after === 'ی' ? null : 'a';
                    break;
                case 'ئ':
                case 'ێ':
                    $vowel = 'e';
                    break;
                default:
                    $consonant = self::CONSONANTS[$letter] ?? null;
            }

            if ($consonant !== null) {
                if ($run === 2 || $run === 1 && ! $hasVowel) {
                    $out .= 'a';
                    $run = 0;
                    $hasVowel = true;
                }
                $out .= $consonant;
                $run++;
            } elseif ($vowel !== null) {
                $out .= $vowel;
                $run = 0;
                $hasVowel = true;
            }
        }

        return $out;
    }
}
