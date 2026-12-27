<?php

namespace Negahi\Sluggable;

/**
 * The characters that are written as another one.
 *
 * @internal
 */
final class Letters
{
    /** Each letter, with the characters of other keyboards, old programs, and PDF files for it. */
    private const FORMS = [
        'ی' => "يىېے\u{FBFC}\u{FBFD}\u{FBFE}\u{FBFF}\u{FEEF}\u{FEF0}\u{FEF1}\u{FEF2}\u{FEF3}\u{FEF4}",
        'ک' => "كڪ\u{FB8E}\u{FB8F}\u{FB90}\u{FB91}\u{FED9}\u{FEDA}\u{FEDB}\u{FEDC}",
        'ه' => "ةۀۂۃہھە\u{FBA4}\u{FBA5}\u{FBA6}\u{FBA7}\u{FBA8}\u{FBA9}\u{FBAA}\u{FBAB}\u{FBAC}\u{FBAD}\u{FE93}\u{FE94}\u{FEE9}\u{FEEA}\u{FEEB}\u{FEEC}",
        'ا' => "أإٱ\u{FE83}\u{FE84}\u{FE87}\u{FE88}\u{FE8D}\u{FE8E}",
        'و' => "ؤ\u{FE85}\u{FE86}\u{FEED}\u{FEEE}",
        'پ' => "\u{FB56}\u{FB57}\u{FB58}\u{FB59}",
        'چ' => "\u{FB7A}\u{FB7B}\u{FB7C}\u{FB7D}",
        'ژ' => "\u{FB8A}\u{FB8B}",
        'گ' => "\u{FB92}\u{FB93}\u{FB94}\u{FB95}",
        'آ' => "\u{FE81}\u{FE82}",
        'ئ' => "\u{FE89}\u{FE8A}\u{FE8B}\u{FE8C}",
        'ب' => "\u{FE8F}\u{FE90}\u{FE91}\u{FE92}",
        'ت' => "\u{FE95}\u{FE96}\u{FE97}\u{FE98}",
        'ث' => "\u{FE99}\u{FE9A}\u{FE9B}\u{FE9C}",
        'ج' => "\u{FE9D}\u{FE9E}\u{FE9F}\u{FEA0}",
        'ح' => "\u{FEA1}\u{FEA2}\u{FEA3}\u{FEA4}",
        'خ' => "\u{FEA5}\u{FEA6}\u{FEA7}\u{FEA8}",
        'د' => "\u{FEA9}\u{FEAA}",
        'ذ' => "\u{FEAB}\u{FEAC}",
        'ر' => "\u{FEAD}\u{FEAE}",
        'ز' => "\u{FEAF}\u{FEB0}",
        'س' => "\u{FEB1}\u{FEB2}\u{FEB3}\u{FEB4}",
        'ش' => "\u{FEB5}\u{FEB6}\u{FEB7}\u{FEB8}",
        'ص' => "\u{FEB9}\u{FEBA}\u{FEBB}\u{FEBC}",
        'ض' => "\u{FEBD}\u{FEBE}\u{FEBF}\u{FEC0}",
        'ط' => "\u{FEC1}\u{FEC2}\u{FEC3}\u{FEC4}",
        'ظ' => "\u{FEC5}\u{FEC6}\u{FEC7}\u{FEC8}",
        'ع' => "\u{FEC9}\u{FECA}\u{FECB}\u{FECC}",
        'غ' => "\u{FECD}\u{FECE}\u{FECF}\u{FED0}",
        'ف' => "\u{FED1}\u{FED2}\u{FED3}\u{FED4}",
        'ق' => "\u{FED5}\u{FED6}\u{FED7}\u{FED8}",
        'ل' => "\u{FEDD}\u{FEDE}\u{FEDF}\u{FEE0}",
        'م' => "\u{FEE1}\u{FEE2}\u{FEE3}\u{FEE4}",
        'ن' => "\u{FEE5}\u{FEE6}\u{FEE7}\u{FEE8}",
        'لا' => "\u{FEF7}\u{FEF8}\u{FEF9}\u{FEFA}\u{FEFB}\u{FEFC}",
        'لآ' => "\u{FEF5}\u{FEF6}",
        '0' => '۰٠', '1' => '۱١', '2' => '۲٢', '3' => '۳٣', '4' => '۴٤', '5' => '۵٥', '6' => '۶٦', '7' => '۷٧', '8' => '۸٨', '9' => '۹٩',
    ];

    /** Letters that arrive as two characters. */
    private const PAIRS = ["ا\u{653}" => 'آ', "ی\u{654}" => 'ئ'];

    /**
     * Accents, vowel marks, stretched lines, thousands separators, apostrophes, and characters that
     * aren't seen. The half-space isn't one of them: it splits words.
     */
    private const IGNORED = '[\x{300}-\x{36F}\x{610}-\x{61A}\x{64B}-\x{65F}\x{670}\x{6D6}-\x{6DC}\x{6DF}-\x{6E8}\x{6EA}-\x{6ED}\x{640}\x{66C}\'\x{2018}\x{2019}\x{2BC}\x{AD}\x{61C}\x{200D}-\x{200F}\x{202A}-\x{202E}\x{2060}-\x{2069}\x{FE00}-\x{FE0F}\x{FEFF}]+';

    /** @var array<string, string>|null */
    private static ?array $folds = null;

    public static function fold(string $text): string
    {
        $text = strtr($text, self::$folds ??= self::folds());
        // The second character of a pair can come after a stretched line or a vowel mark.
        $text = (string) preg_replace('/(?<=[ای])('.self::IGNORED.')(?=[\x{653}\x{654}])/u', '', $text);
        $text = strtr($text, self::PAIRS);

        return (string) preg_replace('/'.self::IGNORED.'/u', '', $text);
    }

    /** @return array<string, string> */
    private static function folds(): array
    {
        $folds = [];
        foreach (self::FORMS as $letter => $forms) {
            foreach (mb_str_split($forms, 1, 'UTF-8') as $form) {
                $folds[$form] = (string) $letter;
            }
        }

        return $folds;
    }
}
