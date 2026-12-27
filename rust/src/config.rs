use std::collections::{BTreeMap, VecDeque};
use std::sync::{Arc, LazyLock, PoisonError, RwLock};

use laravel::config::{Config, Env, Section};
use laravel::container::Container;
use laravel::foundation::ServiceProvider;

use crate::finglish::Spellings;
use crate::{Error, Style};

/// The package's settings, which every slug in the process shares.
///
/// [`SluggableServiceProvider`] reads them from the environment. To set them in code, change the
/// section in the application's `with_config`.
#[derive(Clone, Debug, PartialEq, Section)]
pub struct SluggableConfig {
    /// The alphabet of the slugs, `persian` or `finglish`.
    #[env("SLUG_STYLE", default = "persian")]
    pub style: String,
    /// What goes between the words, `-` or `_`.
    #[env("SLUG_SEPARATOR", default = "-")]
    pub separator: String,
    /// The most characters that a slug can have, with its number.
    #[env("SLUG_MAX_LENGTH", default = 200)]
    pub max_length: usize,
    /// Whether a Persian slug has ۱۴۰۵ where 1405 is usual.
    #[section(default = false)]
    pub persian_digits: bool,
    /// Finglish spellings to add to the included ones, or to change, such as `دیجی‌کالا` to
    /// `digikala`.
    #[section(default = BTreeMap::new())]
    pub words: BTreeMap<String, String>,
}

pub struct Settings {
    pub style: Style,
    pub separator: String,
    pub max_length: usize,
    pub persian_digits: bool,
    pub spellings: Spellings,
}

/// The settings of [`configure`], and what they became.
struct Configured {
    config: SluggableConfig,
    settings: Arc<Settings>,
}

static CURRENT: LazyLock<RwLock<Arc<Configured>>> = LazyLock::new(|| {
    let config = SluggableConfig::default();
    let settings = Settings::from_config(config.clone()).expect("the default settings should be valid");

    RwLock::new(Arc::new(Configured {
        config,
        settings: Arc::new(settings),
    }))
});

type Resolver = Arc<dyn Fn(&mut SluggableConfig) + Send + Sync>;

/// The function of [`settings_using`], if any.
static RESOLVER: RwLock<Option<Resolver>> = RwLock::new(None);

/// What an answer of the resolver became, or `None` when it couldn't be used. It is used again only
/// for an equal answer, to save reading its words again.
struct Resolved {
    base: Arc<Configured>,
    asked: SluggableConfig,
    settings: Option<Arc<Settings>>,
}

/// The last answers, the newest first. There are several, because the tenants of an application take
/// turns.
static RESOLVED: RwLock<VecDeque<Resolved>> = RwLock::new(VecDeque::new());

/// The most answers in [`RESOLVED`].
const KEPT: usize = 16;

/// Asks the application for the settings, such as those that an admin changes in a panel:
///
/// ```
/// use std::sync::RwLock;
///
/// /// What the panel saved. The application fills it when it starts, and after each change.
/// static STYLE: RwLock<String> = RwLock::new(String::new());
///
/// laravel_sluggable_fa::settings_using(|config| {
///     config.style = STYLE.read().unwrap().clone();
/// });
/// # assert_eq!(laravel_sluggable_fa::slug("قیمت طلا"), "قیمت-طلا");
///
/// *STYLE.write().unwrap() = "finglish".to_owned();
/// assert_eq!(laravel_sluggable_fa::slug("قیمت طلا"), "gheymat-tala");
/// ```
///
/// The function gets the settings of the application's configuration. They stay where it leaves a
/// field alone, a text empty, or the length 0. It is called for
/// each operation, such as making a slug, and its answer is never kept, so a change applies at
/// once. It isn't async: read the settings from memory or a cache, not from the database. It can
/// run on several threads at once, and it can't make slugs itself.
///
/// Settings that can't be used, such as an unknown style, are written to the log, and those of the
/// configuration are used.
pub fn settings_using(change: impl Fn(&mut SluggableConfig) + Send + Sync + 'static) {
    *RESOLVER.write().unwrap_or_else(PoisonError::into_inner) = Some(Arc::new(change));
}

/// Returns the settings of now. An operation that needs them more than once asks once, so that they
/// can't change in the middle of it.
pub fn settings() -> Arc<Settings> {
    let base = Arc::clone(&CURRENT.read().unwrap_or_else(PoisonError::into_inner));
    let Some(change) = RESOLVER.read().unwrap_or_else(PoisonError::into_inner).clone() else {
        return Arc::clone(&base.settings);
    };

    let mut asked = base.config.clone();
    change(&mut asked);
    let mut seen = false;
    let same = |known: &&Resolved| Arc::ptr_eq(&known.base, &base) && known.asked == asked;
    if let Some(last) = RESOLVED
        .read()
        .unwrap_or_else(PoisonError::into_inner)
        .iter()
        .find(same)
    {
        if let Some(settings) = &last.settings {
            return Arc::clone(settings);
        }
        seen = true;
    }

    let mut config = asked.clone();
    if config.style.is_empty() {
        config.style.clone_from(&base.config.style);
    }
    if config.separator.is_empty() {
        config.separator.clone_from(&base.config.separator);
    }
    if config.max_length == 0 {
        config.max_length = base.config.max_length;
    }
    let settings = match Settings::from_config(config) {
        Ok(settings) => Some(Arc::new(settings)),
        Err(error) => {
            if !seen {
                tracing::error!(%error, "The settings of laravel_sluggable_fa::settings_using can't be used, so the ones of the configuration are.");
            }
            None
        }
    };
    let used = Arc::clone(settings.as_ref().unwrap_or(&base.settings));
    if !seen {
        let mut resolved = RESOLVED.write().unwrap_or_else(PoisonError::into_inner);
        resolved.truncate(KEPT - 1);
        resolved.push_front(Resolved { base, asked, settings });
    }

    used
}

impl Settings {
    fn from_config(config: SluggableConfig) -> Result<Self, Error> {
        let style = match config.style.as_str() {
            "persian" => Style::Persian,
            "finglish" => Style::Finglish,
            other => {
                return Err(Error::new(format!(
                    "the style is `{other}`, but SLUG_STYLE can only be persian or finglish"
                )));
            }
        };
        check(&config.separator, config.max_length)?;

        Ok(Self {
            style,
            spellings: Spellings::new(&config.words)?,
            separator: config.separator,
            max_length: config.max_length,
            persian_digits: config.persian_digits,
        })
    }
}

pub fn check(separator: &str, max_length: usize) -> Result<(), Error> {
    if separator != "-" && separator != "_" {
        return Err(Error::new(format!(
            "the separator is `{separator}`, but SLUG_SEPARATOR can only be - or _"
        )));
    }
    if max_length < 10 {
        return Err(Error::new(format!(
            "the maximum length is {max_length}, but SLUG_MAX_LENGTH must be 10 or more"
        )));
    }

    Ok(())
}

/// Changes the settings of a program that doesn't register [`SluggableServiceProvider`]. Call it
/// once, while the program starts. [`settings_using`] is for settings that change later.
///
/// # Errors
///
/// Returns an error when a setting has a value that it can't have.
pub fn configure(config: SluggableConfig) -> Result<(), Error> {
    let settings = Arc::new(Settings::from_config(config.clone())?);
    *CURRENT.write().unwrap_or_else(PoisonError::into_inner) = Arc::new(Configured { config, settings });

    Ok(())
}

/// Installs the settings in a Laravel application:
///
/// ```
/// use laravel::Application;
/// use laravel_sluggable_fa::SluggableServiceProvider;
///
/// # fn configure() -> laravel::foundation::ApplicationBuilder {
/// Application::configure().with_providers(|providers| {
///     providers.add(SluggableServiceProvider);
/// })
/// # }
/// ```
pub struct SluggableServiceProvider;

impl ServiceProvider for SluggableServiceProvider {
    fn config(&self, config: &mut Config, env: &Env) {
        config.discover(env!("CARGO_CRATE_NAME"), env);
    }

    async fn boot(&self, _: &Container) -> laravel::Result<()> {
        configure(laravel::config().section::<SluggableConfig>().clone())?;

        Ok(())
    }
}
