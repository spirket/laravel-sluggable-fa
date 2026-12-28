use laravel_sluggable_fa::{SluggableConfig, configure, finglish, settings_using, slug};
use std::sync::{Mutex, MutexGuard, PoisonError};

/// The settings are the process's, so the tests that read or change them take turns.
static SETTINGS: Mutex<()> = Mutex::new(());

fn with(change: impl FnOnce(&mut SluggableConfig)) -> MutexGuard<'static, ()> {
    let guard = SETTINGS.lock().unwrap_or_else(PoisonError::into_inner);
    let mut config = SluggableConfig::default();
    change(&mut config);
    configure(config).unwrap();

    guard
}

#[derive(serde::Deserialize)]
struct Title {
    text: String,
    persian: String,
    finglish: String,
}

/// The three packages read the same titles, so that they make the same slugs.
#[test]
fn reference() {
    let _guard = with(|_| ());
    let titles: Vec<Title> = serde_json::from_str(include_str!("../testdata/slugs.json")).unwrap();
    assert!(titles.len() >= 40);
    for title in titles {
        assert_eq!(slug(&title.text), title.persian, "{:?}", title.text);
        assert_eq!(finglish(&title.text), title.finglish, "{:?}", title.text);
    }
}

/// The marks of other scripts are parts of their words, as in Go and PHP.
#[test]
fn marks_stay_in_their_words() {
    let _guard = with(|_| ());
    assert_eq!(slug("हिन्दी और ที่นี่"), "हिन्दी-और-ที่นี่");
}

/// A letter that has no plain form stays, and doesn't become a punctuation mark.
#[test]
fn letters_never_become_punctuation() {
    let _guard = with(|_| ());
    assert_eq!(slug("Əli Bakı"), "əli-baki");
    for c in ('\u{C0}'..='\u{24F}').chain('\u{1E00}'..='\u{1EFF}') {
        let made = slug(&format!("a{c}b"));
        assert!(
            made.chars().all(|c| c.is_alphanumeric() || c == '-'),
            "{c} became {made}"
        );
        assert_eq!(slug(&made), made, "{c}");
    }
}

#[test]
fn shared_files_are_copies() {
    for file in ["words.json", "testdata/slugs.json", "LICENSE"] {
        let read =
            |folder: &str| std::fs::read_to_string(format!("{}/{folder}{file}", env!("CARGO_MANIFEST_DIR"))).unwrap();
        assert_eq!(read(""), read("../"), "copy {file} to rust/");
    }
}

#[test]
fn titles_that_look_the_same_have_one_slug() {
    let _guard = with(|_| ());
    for titles in [
        &[
            "کتاب‌های تاریخی",
            "كتاب‌هاي تاريخي",
            "کتاب های تاریخی",
            "ﻛﺘﺎب‌های تاریخی",
            "کـتاب‌های تاریخی",
        ][..],
        &["خانۀ ما", "خانهٔ ما", "خانه‌ی ما", "خانه ما"],
        &["سال ۱۴۰۵", "سال ١٤٠٥", "سال 1405"],
        &["شهر", "شَهر", "شهرِ"],
    ] {
        for title in titles {
            assert_eq!(slug(title), slug(titles[0]));
            assert_eq!(finglish(title), finglish(titles[0]));
        }
    }
}

#[test]
fn letters_stay() {
    let _guard = with(|_| ());
    let alphabet = "آابپتثجچحخدذرزژسشصضطظعغفقکگلمنوهیئ";
    assert_eq!(slug(alphabet), alphabet);
}

#[test]
fn settings() {
    let guard = with(|config| {
        config.separator = "_".into();
        config.persian_digits = true;
        config.max_length = 12;
    });
    assert_eq!(slug("قیمت طلا در 1405"), "قیمت_طلا_در");
    assert_eq!(slug("طلا 1405"), "طلا_۱۴۰۵");
    assert_eq!(finglish("طلا ۱۴۰۵"), "tala_1405");
    drop(guard);

    let _guard = with(|config| config.style = "finglish".into());
    assert_eq!(slug("قیمت طلا"), "gheymat-tala");
}

#[test]
fn long_text() {
    let _guard = with(|config| config.max_length = 10);
    assert_eq!(slug("کتاب تاریخ ایران"), "کتاب-تاریخ");
    assert_eq!(slug("کتاب تاریخی ایران"), "کتاب");
    assert_eq!(slug("abcdefghijklmnop"), "abcdefghij");
}

#[test]
fn words() {
    let _guard = with(|config| {
        config.words = [("ديجي‌كالا", "DigiKala"), ("تهران مال", "Tehran Mall"), ("طلا", "gold")]
            .map(|(word, latin)| (word.to_owned(), latin.to_owned()))
            .into();
    });
    assert_eq!(finglish("خرید از دیجی کالا"), "kharid-az-digikala");
    assert_eq!(finglish("تهران مال"), "tehran-mall");
    assert_eq!(finglish("تهران طلا"), "tehran-gold");
}

#[test]
fn bad_settings() {
    let _guard = with(|_| ());
    let changes: [fn(&mut SluggableConfig); 5] = [
        |config| config.style = "arabic".into(),
        |config| config.separator = "/".into(),
        |config| config.max_length = 3,
        |config| config.words = [("!".to_owned(), "x".to_owned())].into(),
        |config| config.words = [("طلا".to_owned(), String::new())].into(),
    ];
    for change in changes {
        let mut config = SluggableConfig::default();
        change(&mut config);
        assert!(configure(config).is_err());
    }
    assert_eq!(slug("طلا"), "طلا");
}

/// The function of `settings_using` stays, so at the end it leaves the configuration as it is.
#[test]
fn settings_from_the_application() {
    static SAVED: Mutex<Option<SluggableConfig>> = Mutex::new(None);
    let save = |change: fn(&mut SluggableConfig)| {
        let mut config = SluggableConfig {
            style: String::new(),
            separator: String::new(),
            max_length: 0,
            ..SluggableConfig::default()
        };
        change(&mut config);
        *SAVED.lock().unwrap() = Some(config);
    };

    let _guard = with(|config| config.separator = "_".into());
    settings_using(|config| {
        if let Some(saved) = &*SAVED.lock().unwrap() {
            config.clone_from(saved);
        }
    });
    assert_eq!(slug("قیمت طلا"), "قیمت_طلا");

    // Each change applies to the next slug, and what is empty comes from the configuration.
    save(|config| config.style = "finglish".into());
    assert_eq!(slug("قیمت طلا"), "gheymat_tala");
    save(|config| {
        config.separator = "-".into();
        config.max_length = 10;
        config.persian_digits = true;
    });
    assert_eq!(slug("قیمت طلا 1405"), "قیمت-طلا");
    assert_eq!(slug("طلا 1405"), "طلا-۱۴۰۵");
    save(|config| config.words = [("طلا".to_owned(), "gold".to_owned())].into());
    assert_eq!(finglish("طلا"), "gold");

    // Settings that can't be used leave the configuration, and a later answer works again.
    let wrong: [fn(&mut SluggableConfig); 3] = [
        |config| config.style = "arabic".into(),
        |config| config.max_length = 3,
        |config| config.words = [("!".to_owned(), "x".to_owned())].into(),
    ];
    for change in wrong {
        save(change);
        SAVED.lock().unwrap().as_mut().unwrap().separator = "-".into();
        assert_eq!(slug("قیمت طلا"), "قیمت_طلا");
        assert_eq!(slug("قیمت طلا"), "قیمت_طلا");
    }
    save(|config| config.separator = "-".into());
    assert_eq!(slug("قیمت طلا"), "قیمت-طلا");

    *SAVED.lock().unwrap() = None;
}

/// Every mix of these characters makes a slug that is clean, and whose own slug is itself.
#[test]
fn random_text() {
    let _guard = with(|_| ());
    let characters: Vec<char> = "اآبهیيكو ‌ـ-_/٪؟۱٣7aZéİß\u{653}\u{654}\u{64e}ﻻﻛئءعخنگچ日я😀'"
        .chars()
        .collect();
    let mut seed: u64 = 1405;
    for _ in 0..20_000 {
        let mut text = String::new();
        for _ in 0..12 {
            // Xorshift, so that a failure repeats.
            seed ^= seed << 13;
            seed ^= seed >> 7;
            seed ^= seed << 17;
            text.push(characters[(seed % characters.len() as u64) as usize]);
        }
        for make in [slug, finglish] {
            let made = make(&text);
            assert_eq!(make(&made), made, "{text:?}");
            assert!(
                !made.starts_with('-') && !made.ends_with('-') && !made.contains("--"),
                "{text:?} made {made:?}"
            );
            assert!(!made.contains([' ', '/', '\u{200c}']), "{text:?} made {made:?}");
        }
        assert!(finglish(&text).is_ascii(), "{text:?}");
    }
}
