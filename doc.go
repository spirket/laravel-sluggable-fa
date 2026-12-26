// Package slug makes URL slugs from Persian text for Laravel Go models.
//
//	slug.Make("كتاب‌هاي تاريخي ۱۴۰۵")     // کتاب-های-تاریخی-1405
//	slug.Finglish("قیمت طلا در ۱۴۰۵")    // gheymat-tala-dar-1405
//
// Two titles that look the same get the same slug, whichever keyboard they were
// typed with. A model gets its slug from its hooks:
//
//	func (Post) SlugOptions() slug.Options {
//		return slug.Options{From: []string{"title"}}
//	}
//
//	func (p *Post) Creating(ctx context.Context) error {
//		return slug.Creating(ctx, p)
//	}
//
//	func (p *Post) Updating(ctx context.Context, values db.Values) error {
//		return slug.Updating(ctx, p, values)
//	}
package slug
