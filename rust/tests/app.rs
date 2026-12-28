use laravel::Application;
use laravel::model::{Changes, Draft, Hooks, create, model, update};
use laravel_sluggable_fa::{SlugOptions, SluggableServiceProvider, Style};

laravel::db::migrations!(fn migrations = "tests/migrations");

#[model(hooks)]
pub struct Post {
    pub id: i64,
    pub title: String,
    pub slug: String,
}

impl Post {
    fn slugs() -> SlugOptions<Self, String> {
        SlugOptions::new(Self::slug).from(Self::title)
    }
}

impl Hooks for Post {
    async fn creating(post: &mut Draft<Self>) -> laravel::Result<()> {
        Self::slugs().creating(post).await
    }

    async fn updating(&mut self, changes: &Changes<Self>) -> laravel::Result<()> {
        Self::slugs().updating(self, changes).await
    }
}

#[model(hooks)]
pub struct Product {
    pub id: i64,
    pub shop_id: Option<i64>,
    pub name: String,
    pub brand: Option<String>,
    pub link: Option<String>,
}

impl Product {
    fn slugs() -> SlugOptions<Self, Option<String>> {
        SlugOptions::new(Self::link)
            .from(Self::name)
            .from(Self::brand)
            .scope(Self::shop_id)
            .on_update()
            .style(Style::Finglish)
            .max_length(20)
    }
}

impl Hooks for Product {
    async fn creating(product: &mut Draft<Self>) -> laravel::Result<()> {
        Self::slugs().creating(product).await
    }

    async fn updating(&mut self, changes: &Changes<Self>) -> laravel::Result<()> {
        Self::slugs().updating(self, changes).await
    }
}

fn sqlite() -> Application {
    application("sqlite::memory:")
}

fn application(url: &str) -> Application {
    Application::configure()
        .for_testing(env!("CARGO_MANIFEST_DIR"))
        .with_envs([("DATABASE_URL", url)])
        .with_providers(|providers| {
            providers.add(SluggableServiceProvider);
        })
        .with_migrations(migrations())
        .refresh_database()
        .create()
}

/// Defines a test for SQLite, and for the databases in `SLUG_TEST_POSTGRES_URL` and
/// `SLUG_TEST_MYSQL_URL` when they are set.
macro_rules! each_database {
    ($name:ident) => {
        mod $name {
            use super::*;

            #[laravel::test(app = super::sqlite)]
            async fn sqlite(_app: Application) -> laravel::Result<()> {
                super::$name().await
            }

            #[test]
            fn postgres() {
                on("SLUG_TEST_POSTGRES_URL");
            }

            #[test]
            fn mysql() {
                on("SLUG_TEST_MYSQL_URL");
            }

            fn on(variable: &str) {
                let Ok(url) = std::env::var(variable) else {
                    eprintln!("skipped: {variable} isn't set");
                    return;
                };
                tokio::runtime::Builder::new_current_thread()
                    .enable_all()
                    .build()
                    .unwrap()
                    .block_on(async {
                        let app = application(&url);
                        app.scope(async || super::$name().await).await.unwrap();
                    });
            }
        }
    };
}

async fn post(title: &str) -> laravel::Result<Post> {
    create!(Post {
        title: title.to_owned()
    })
    .await
}

each_database!(creating);

async fn creating() -> laravel::Result<()> {
    assert_eq!(post("كتاب‌هاي تاريخي").await?.slug, "کتاب-های-تاریخی");
    assert_eq!(post("کتاب‌های تاریخی").await?.slug, "کتاب-های-تاریخی-2");
    assert_eq!(post("کتاب های تاریخی!").await?.slug, "کتاب-های-تاریخی-3");
    assert_eq!(post("کتاب های").await?.slug, "کتاب-های");
    for expected in ["قیمت-امروز-طلا", "قیمت-امروز-طلا-2"] {
        let post = create!(Post {
            title: "طلا".to_owned(),
            slug: "قيمت امروز/طلا".to_owned(),
        })
        .await?;
        assert_eq!(post.slug, expected);
    }
    assert_eq!(post("؟!").await.unwrap_err().status(), 422);

    Ok(())
}

each_database!(collation);

async fn collation() -> laravel::Result<()> {
    for title in ["آب", "اب", "مسئله", "مسیله", "آب", "اب"] {
        post(title).await?;
    }

    Ok(())
}

each_database!(many_rows_with_one_title);

async fn many_rows_with_one_title() -> laravel::Result<()> {
    assert_eq!(post("طلا").await?.slug, "طلا");
    for number in 2..=25 {
        assert_eq!(post("طلا").await?.slug, format!("طلا-{number}"));
    }

    Ok(())
}

each_database!(many_rows_with_one_long_title);

/// A long title is cut before its number.
async fn many_rows_with_one_long_title() -> laravel::Result<()> {
    let title = "قیمت طلا و سکه ".repeat(16);
    for number in 1..=101 {
        let slug = post(&title).await?.slug;
        assert!(slug.chars().count() <= 200);
        assert!(number == 1 || slug.ends_with(&format!("-{number}")), "{slug}");
    }

    Ok(())
}

each_database!(number_in_a_title);

/// A number that belongs to another title isn't one of the package's.
async fn number_in_a_title() -> laravel::Result<()> {
    for (title, slug) in [
        ("iphone", "iphone"),
        ("iphone 15", "iphone-15"),
        ("iphone", "iphone-2"),
        ("iphone", "iphone-3"),
        ("طلا", "طلا"),
        ("طلا ۲", "طلا-2"),
        ("طلا 999999999", "طلا-999999999"),
        ("طلا", "طلا-3"),
        ("طلا", "طلا-4"),
    ] {
        assert_eq!(post(title).await?.slug, slug);
    }

    Ok(())
}

each_database!(updating);

async fn updating() -> laravel::Result<()> {
    post("نقره").await?;
    let mut gold = post("طلا").await?;

    // A link stays when its title changes.
    update!(gold {
        title: "سکه".to_owned()
    })
    .await?;
    assert_eq!(gold.slug, "طلا");

    // The application changes it.
    update!(gold {
        slug: "نقره".to_owned()
    })
    .await?;
    assert_eq!(gold.slug, "نقره-2");
    update!(gold {
        slug: "سكه بهار".to_owned()
    })
    .await?;
    assert_eq!(gold.slug, "سکه-بهار");

    // An empty slug is made from the title again.
    update!(gold { slug: String::new() }).await?;
    assert_eq!(gold.slug, "سکه");
    assert_eq!(Post::find_or_fail(gold.id).await?.slug, "سکه");

    Ok(())
}

each_database!(on_update_and_scope);

async fn on_update_and_scope() -> laravel::Result<()> {
    async fn product(shop: Option<i64>, name: &str, brand: Option<&str>) -> laravel::Result<Product> {
        create!(Product {
            shop_id: shop,
            name: name.to_owned(),
            brand: brand.map(str::to_owned),
        })
        .await
    }
    let link = |product: &Product| product.link.clone().unwrap_or_default();

    assert_eq!(link(&product(Some(1), "گوشی", Some("Apple")).await?), "gooshi-apple");
    assert_eq!(link(&product(Some(2), "گوشی", Some("Apple")).await?), "gooshi-apple");
    assert_eq!(link(&product(None, "گوشی", Some("Apple")).await?), "gooshi-apple");
    assert_eq!(link(&product(None, "گوشی", Some("Apple")).await?), "gooshi-apple-2");
    let mut phone = product(Some(1), "گوشی", Some("Apple")).await?;
    assert_eq!(link(&phone), "gooshi-apple-2");

    // The number stays when the text makes the same slug, and goes with the name.
    update!(phone {
        name: "گوشي".to_owned()
    })
    .await?;
    assert_eq!(link(&phone), "gooshi-apple-2");
    update!(phone {
        name: "ساعت".to_owned()
    })
    .await?;
    assert_eq!(link(&phone), "saat-apple");
    update!(phone { brand: None }).await?;
    assert_eq!(link(&phone), "saat");

    // The number of a name isn't the package's, so it goes with the name.
    let mut year = product(Some(1), "گزارش 1404", None).await?;
    assert_eq!(link(&year), "gazarsh-1404");
    update!(year {
        name: "گزارش".to_owned()
    })
    .await?;
    assert_eq!(link(&year), "gazarsh");

    // A slug by hand wins over the name in the same write.
    update!(phone {
        name: "کیف".to_owned(),
        link: "طلا".to_owned()
    })
    .await?;
    assert_eq!(link(&phone), "tala");

    // A long slug leaves room for its number.
    let long = "abcdefghijklmnopqrstuvwxyz";
    assert_eq!(link(&product(Some(1), long, None).await?), "abcdefghijklmnopqrst");
    assert_eq!(link(&product(Some(1), long, None).await?), "abcdefghijklmnopqr-2");
    let mut third = product(Some(1), long, None).await?;
    assert_eq!(link(&third), "abcdefghijklmnopqr-3");
    product(Some(1), long, None).await?;

    // Its number stays when the new name has the same slug.
    update!(third {
        name: format!("{long}!")
    })
    .await?;
    assert_eq!(link(&third), "abcdefghijklmnopqr-3");

    Ok(())
}

each_database!(finding);

async fn finding() -> laravel::Result<()> {
    let books = post("کتاب‌های تاریخی").await?;
    for text in ["کتاب-های-تاریخی", "كتاب-هاي-تاريخي", "کتاب‌های-تاریخی"] {
        assert_eq!(Post::slugs().find(text).await?.map(|post| post.id), Some(books.id));
    }
    for text in ["طلا", "", "!"] {
        assert!(Post::slugs().find(text).await?.is_none());
    }
    let others = Post::query().filter(Post::title.eq("طلا"));
    assert!(Post::slugs().find_in(others, &books.slug).await?.is_none());

    Ok(())
}
