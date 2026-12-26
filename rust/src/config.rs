use std::collections::BTreeMap;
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

static CURRENT: LazyLock<RwLock<Arc<Settings>>> = LazyLock::new(|| {
    let settings = Settings::from_config(SluggableConfig::default()).expect("the default settings should be valid");

    RwLock::new(Arc::new(settings))
});

pub fn settings() -> Arc<Settings> {
    Arc::clone(&CURRENT.read().unwrap_or_else(PoisonError::into_inner))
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
/// once, while the program starts.
///
/// # Errors
///
/// Returns an error when a setting has a value that it can't have.
pub fn configure(config: SluggableConfig) -> Result<(), Error> {
    let settings = Settings::from_config(config)?;
    *CURRENT.write().unwrap_or_else(PoisonError::into_inner) = Arc::new(settings);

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
