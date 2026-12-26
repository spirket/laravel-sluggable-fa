use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("posts", |table| {
            table.id();
            table.string("title");
            table.string("slug").unique();
        })
        .await?;
    tx.schema()
        .create("products", |table| {
            table.id();
            table.big_integer("shop_id").nullable();
            table.string("name");
            table.string("brand").nullable();
            table.string("link").nullable();
            table.unique(["shop_id", "link"]);
        })
        .await
}
