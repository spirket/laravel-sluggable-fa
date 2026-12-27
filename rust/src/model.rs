use std::sync::Arc;

use laravel::db::{self, Condition, Decode, IntoExpr, col};
use laravel::model::{Changes, Column, ComparableTo, Draft, Model};

use crate::Style;
use crate::config::{Settings, check, settings};
use crate::slug::shorten;

/// A column that a slug can be made of.
pub trait SlugText: Send + Sync + 'static {
    /// Returns the column's text, which is empty for `None`.
    fn slug_text(&self) -> String;
}

impl SlugText for String {
    fn slug_text(&self) -> String {
        self.clone()
    }
}

impl<T: SlugText> SlugText for Option<T> {
    fn slug_text(&self) -> String {
        self.as_ref().map(SlugText::slug_text).unwrap_or_default()
    }
}

macro_rules! numbers {
    ($($number:ty)*) => {$(
        impl SlugText for $number {
            fn slug_text(&self) -> String {
                self.to_string()
            }
        }
    )*};
}

numbers!(i16 i32 i64 u16 u32 u64);

/// The columns of a row, before it is inserted or while it is updated.
enum Values<'a, M> {
    New(&'a Draft<M>),
    Changed(&'a M),
}

impl<M> Values<'_, M> {
    fn get<T: 'static>(&self, column: Column<M, T>) -> Option<&T> {
        match self {
            Self::New(draft) => draft.get(column),
            Self::Changed(model) => Some(column.get(model)),
        }
    }
}

type Source<M> = Arc<dyn Fn(&Values<'_, M>) -> String + Send + Sync>;
type Scope<M> = Arc<dyn Fn(&Values<'_, M>) -> Condition + Send + Sync>;
type Changed<M> = Arc<dyn Fn(&Changes<M>) -> bool + Send + Sync>;

/// The slug of a model. Call [`creating`](Self::creating) and [`updating`](Self::updating) from the
/// model's hooks:
///
/// ```no_run
/// use laravel::model::{Changes, Draft, Hooks, model};
/// use laravel_sluggable_fa::SlugOptions;
///
/// #[model(hooks)]
/// pub struct Post {
///     pub id: i64,
///     pub title: String,
///     pub slug: String,
/// }
///
/// impl Post {
///     fn slugs() -> SlugOptions<Self, String> {
///         SlugOptions::new(Self::slug).from(Self::title)
///     }
/// }
///
/// impl Hooks for Post {
///     async fn creating(post: &mut Draft<Self>) -> laravel::Result<()> {
///         Self::slugs().creating(post).await
///     }
///
///     async fn updating(&mut self, changes: &Changes<Self>) -> laravel::Result<()> {
///         Self::slugs().updating(self, changes).await
///     }
/// }
/// ```
#[must_use]
pub struct SlugOptions<M, T> {
    to: Column<M, T>,
    from: Vec<(Source<M>, Changed<M>)>,
    scope: Vec<Scope<M>>,
    on_update: bool,
    style: Option<Style>,
    separator: Option<String>,
    max_length: Option<usize>,
}

impl<M, T> SlugOptions<M, T>
where
    M: Model,
    T: SlugText + From<String> + IntoExpr + Decode + Clone,
{
    /// Describes the slug in a column, which is a `String` or an `Option<String>`.
    pub fn new(to: Column<M, T>) -> Self {
        Self {
            to,
            from: Vec::new(),
            scope: Vec::new(),
            on_update: false,
            style: None,
            separator: None,
            max_length: None,
        }
    }

    /// Adds a column that the slug is made of. Call it again for more columns.
    pub fn from<S: SlugText>(mut self, column: Column<M, S>) -> Self {
        self.from.push((
            Arc::new(move |values| values.get(column).map(SlugText::slug_text).unwrap_or_default()),
            Arc::new(move |changes| changes.has(column)),
        ));
        self
    }

    /// Lets the rows with another value in this column have the same slug, such as the products of
    /// two shops.
    pub fn scope<S>(mut self, column: Column<M, S>) -> Self
    where
        S: ComparableTo<S> + Clone + Send + Sync + 'static,
    {
        self.scope.push(Arc::new(move |values| match values.get(column) {
            Some(value) => column.eq(value.clone()),
            None => col(column.name()).is_null(),
        }));
        self
    }

    /// Makes a new slug when the [`from`](Self::from) columns change. Without it a slug stays the
    /// same, so that its links keep working.
    pub fn on_update(mut self) -> Self {
        self.on_update = true;
        self
    }

    /// Replaces the style of the settings.
    pub fn style(mut self, style: Style) -> Self {
        self.style = Some(style);
        self
    }

    /// Replaces the separator of the settings, with `-` or `_`.
    pub fn separator(mut self, separator: impl Into<String>) -> Self {
        self.separator = Some(separator.into());
        self
    }

    /// Replaces the maximum length of the settings, which is 10 or more.
    pub fn max_length(mut self, length: usize) -> Self {
        self.max_length = Some(length);
        self
    }

    /// Gives a new row its slug. A slug that the application set is cleaned, and used in place of
    /// the [`from`](Self::from) columns.
    ///
    /// # Errors
    ///
    /// Returns a 422 error when the text has no letters or digits.
    pub async fn creating(&self, draft: &mut Draft<M>) -> laravel::Result<()> {
        let slug = {
            let values = Values::New(draft);
            let by_hand = values.get(self.to).map(SlugText::slug_text).unwrap_or_default();
            let rules = self.rules()?;
            let slug = self.make(&rules, &by_hand, &values)?;
            let rows = self.rows(&values);
            self.unique(&rules, slug, rows).await?
        };
        draft.set(self.to, T::from(slug));

        Ok(())
    }

    /// Keeps the slug of a row right. It cleans a slug that the application changed, makes one for a
    /// row that has none, and follows the [`from`](Self::from) columns after
    /// [`on_update`](Self::on_update).
    ///
    /// # Errors
    ///
    /// Returns a 422 error when the text has no letters or digits.
    pub async fn updating(&self, model: &mut M, changes: &Changes<M>) -> laravel::Result<()> {
        let stored = changes.old(self.to).slug_text();
        let current = self.to.get(model).slug_text();
        let by_hand = if current == stored { "" } else { current.as_str() };
        let follows = self.on_update && self.from.iter().any(|(_, changed)| changed(changes));
        if by_hand.is_empty() && !current.is_empty() && !follows {
            return Ok(());
        }

        let slug = {
            let values = Values::Changed(model);
            let rules = self.rules()?;
            let slug = self.make(&rules, by_hand, &values)?;
            if by_hand.is_empty() && (stored == slug || rules.number_of(&stored, &slug).is_some()) {
                *self.to.__get_mut(model) = T::from(stored);
                return Ok(());
            }
            let mut rows = self.rows(&values);
            rows = rows.filter(!M::META.key.eq(M::META.key.get(model).clone()));
            self.unique(&rules, slug, rows).await?
        };
        *self.to.__get_mut(model) = T::from(slug);

        Ok(())
    }

    /// Finds the model with a slug, which can come from a link that was typed on another keyboard.
    ///
    /// # Errors
    ///
    /// Returns the error of the database.
    pub async fn find(&self, text: &str) -> laravel::Result<Option<M>> {
        self.find_in(laravel::model::__query::<M>(), text).await
    }

    /// Finds the model with a slug among the rows of a query, for a model whose slugs are unique in
    /// a [`scope`](Self::scope).
    ///
    /// # Errors
    ///
    /// Returns the error of the database.
    pub async fn find_in(&self, query: db::Builder<M>, text: &str) -> laravel::Result<Option<M>> {
        let with = |slug: &str| query.clone().filter(col(self.to.name()).eq(slug.to_owned()));
        if let Some(model) = with(text).first().await? {
            return Ok(Some(model));
        }
        let clean = self.rules()?.slug(text);
        if clean.is_empty() || clean == text {
            return Ok(None);
        }

        with(&clean).first().await
    }

    fn rules(&self) -> laravel::Result<Rules> {
        let settings = settings();
        let rules = Rules {
            style: self.style.unwrap_or(settings.style),
            separator: self.separator.clone().unwrap_or_else(|| settings.separator.clone()),
            max_length: self.max_length.unwrap_or(settings.max_length),
            settings,
        };
        check(&rules.separator, rules.max_length)?;

        Ok(rules)
    }

    /// Returns the slug of a text, or of the `from` columns when the text is empty.
    fn make(&self, rules: &Rules, by_hand: &str, values: &Values<'_, M>) -> laravel::Result<String> {
        let slug = if by_hand.is_empty() {
            let parts: Vec<String> = self.from.iter().map(|(text, _)| text(values)).collect();
            rules.slug(&parts.join(" "))
        } else {
            rules.slug(by_hand)
        };
        if slug.is_empty() {
            return Err(laravel::abort_with(
                422,
                format!("The {} has no letters or digits to make a link of.", M::META.table),
            ));
        }

        Ok(slug)
    }

    /// Returns the rows that can't share a slug with this one.
    fn rows(&self, values: &Values<'_, M>) -> db::Builder<M> {
        self.scope
            .iter()
            .fold(laravel::model::__query::<M>(), |rows, scope| rows.filter(scope(values)))
    }

    /// Returns the slug, with a number after it when another row has it. The database compares the
    /// slugs, because its collation can take two different slugs for the same one, as MySQL does
    /// with آ and ا.
    async fn unique(&self, rules: &Rules, slug: String, rows: db::Builder<M>) -> laravel::Result<String> {
        let taken = |slug: &str| rows.clone().filter(col(self.to.name()).eq(slug.to_owned())).exists();
        if !taken(&slug).await? {
            return Ok(slug);
        }

        // One query finds the highest number, so that the thousandth row with a title doesn't need
        // a thousand queries. A long slug is shorter before a longer number, so what the slugs start
        // with leaves room for any number.
        let separator = &rules.separator;
        let room = rules.max_length.saturating_sub(separator.len() + MAX_DIGITS).max(1);
        let start = if slug.chars().count() > room {
            shorten(&slug, separator, room)
        } else {
            format!("{slug}{separator}")
        };
        let numbered: Vec<T> = rows
            .clone()
            .filter(col(self.to.name()).like(format!("{start}%")))
            .pluck(self.to)
            .await?;
        let mut next = numbered
            .iter()
            .filter_map(|other| rules.number_of(&other.slug_text(), &slug))
            .max()
            .map_or(2, |number| number + 1);
        loop {
            let candidate = rules.with_number(&slug, next);
            if !taken(&candidate).await? {
                return Ok(candidate);
            }
            next += 1;
        }
    }
}

/// The most digits of a number that [`Rules::number_of`] reads.
const MAX_DIGITS: usize = 9;

/// The settings with the options of one model, for one operation.
struct Rules {
    settings: Arc<Settings>,
    style: Style,
    separator: String,
    max_length: usize,
}

impl Rules {
    fn slug(&self, text: &str) -> String {
        self.settings.slug(text, self.style, &self.separator, self.max_length)
    }

    /// Returns a text with a number after it, cut to leave room for the number.
    fn with_number(&self, text: &str, number: u32) -> String {
        let end = format!("{}{number}", self.separator);

        shorten(text, &self.separator, self.max_length - end.len()) + &end
    }

    /// Returns the number with which [`with_number`](Self::with_number) makes a slug of a text.
    fn number_of(&self, slug: &str, text: &str) -> Option<u32> {
        let (_, number) = slug.rsplit_once(&self.separator)?;
        let number = number.parse().ok().filter(|_| number.len() <= MAX_DIGITS)?;

        (number > 1 && self.with_number(text, number) == slug).then_some(number)
    }
}
