package slug

import (
	"cmp"
	"context"
	"errors"
	"fmt"
	"net/http"
	"reflect"
	"slices"
	"strconv"
	"strings"

	"go.laravel.com/db"
	"go.laravel.com/model"
)

// Options describe the slug of a model, which returns them from a SlugOptions
// method.
type Options struct {
	// From are the columns that the slug is made of, in order.
	From []string
	// To is the column that holds the slug, and it is slug unless set. Its field
	// is a string or a *string.
	To string
	// Scope are the columns whose rows share the slugs: with "shop_id", two
	// shops can have the same slug.
	Scope []string
	// OnUpdate makes a new slug when the From columns change. Without it a slug
	// stays the same, so that its links keep working.
	OnUpdate bool
	// Style, Separator, and MaxLength replace the ones in [Config].
	Style     Style
	Separator string
	MaxLength int
}

// Sluggable is a model that has a slug.
type Sluggable interface {
	SlugOptions() Options
}

// EmptyError is the error for a model whose text has no letters or digits to
// make a slug of. It is a 422 response.
type EmptyError struct {
	Model string
	From  []string
}

func (e *EmptyError) Error() string {
	return fmt.Sprintf("slug: the %s of the %s has no letters or digits to make a slug of", strings.Join(e.From, " and "), e.Model)
}

// StatusCode returns 422.
func (e *EmptyError) StatusCode() int { return http.StatusUnprocessableEntity }

// Creating gives a new row its slug. Call it from the model's Creating hook. A
// slug that the application set is cleaned, and used in place of the From
// columns.
func Creating[M any](ctx context.Context, m *M) error {
	s, err := of(m)
	if err != nil {
		return err
	}
	text, err := s.make(textOf(s.field(s.To)), nil)
	if err != nil {
		return err
	}
	text, err = unique[M](ctx, s, text, nil, nil)
	if err != nil {
		return err
	}
	setText(s.field(s.To), text)

	return nil
}

// Updating keeps the slug of a row right. Call it from the model's Updating
// hook. It cleans a slug that the application changed, makes one for a row that
// has none, and follows the From columns when the options have OnUpdate.
func Updating[M any](ctx context.Context, m *M, values db.Values) error {
	s, err := of(m)
	if err != nil {
		return err
	}
	written, writes := values[s.To]
	follows := s.OnUpdate && slices.ContainsFunc(s.From, func(column string) bool {
		_, ok := values[column]
		return ok
	})
	if !writes && !follows {
		return nil
	}
	for _, column := range slices.Concat([]string{s.To}, s.From, s.Scope) {
		if _, ok := values[column].(db.Expr); ok {
			return nil // Only the database knows the value.
		}
	}

	key := model.Keys([]M{*m})[0]
	stored, err := stored[M](ctx, s, key)
	if err != nil {
		return err
	}
	byHand := ""
	if writes {
		if byHand = textOf(reflect.ValueOf(written)); byHand == stored {
			byHand = ""
			if stored != "" && !follows {
				return nil
			}
		}
	}
	text, err := s.make(byHand, values)
	if err != nil {
		return err
	}
	if byHand == "" {
		keeps := stored == text
		if !keeps && s.isNumbered(stored, text) {
			// گزارش-1404 has a number after گزارش too, but from its own title.
			old, err := madeOf[M](ctx, s, key)
			if err != nil {
				return err
			}
			keeps = old == text
		}
		if keeps {
			return nil
		}
	}
	if text, err = unique[M](ctx, s, text, values, key); err != nil {
		return err
	}
	values[s.To] = text
	if s.field(s.To).Kind() == reflect.Pointer {
		values[s.To] = &text
	}

	return nil
}

// Find returns the model with a slug, which can come from a link that was typed
// on another keyboard. It returns *db.NotFoundError when there is none, as
// model.Find does.
//
// Scope limits the rows, for a model whose slugs are unique in a scope.
func Find[M any](ctx context.Context, text string, scope ...func(*model.Builder[M]) *model.Builder[M]) (M, error) {
	var m M
	s, err := of(&m)
	if err != nil {
		return m, err
	}
	query := model.Query[M]()
	for _, limit := range scope {
		query = query.Scope(limit)
	}
	m, err = query.WhereEq(s.To, text).First(ctx)
	missing := (*db.NotFoundError)(nil)
	if clean := s.clean(text); errors.As(err, &missing) && clean != "" && clean != text {
		return query.WhereEq(s.To, clean).First(ctx)
	}

	return m, err
}

// slugger is a model with its options and the settings.
type slugger struct {
	Options
	cfg   *Config
	model reflect.Value
}

func of[M any](m *M) (*slugger, error) {
	v := reflect.ValueOf(m).Elem()
	name := v.Type().Name()
	described, ok := any(m).(Sluggable)
	if !ok {
		return nil, fmt.Errorf("slug: %s needs a method: func (%[1]s) SlugOptions() slug.Options", name)
	}
	s := &slugger{Options: described.SlugOptions(), cfg: settings(), model: v}
	s.To = cmp.Or(s.To, "slug")
	s.Style = cmp.Or(s.Style, s.cfg.Style)
	s.Separator = cmp.Or(s.Separator, s.cfg.Separator)
	s.MaxLength = cmp.Or(s.MaxLength, s.cfg.MaxLength)

	if err := check(s.Style, s.Separator, s.MaxLength); err != nil {
		return nil, fmt.Errorf("%w (in the SlugOptions of %s)", err, name)
	}
	if len(s.From) == 0 {
		return nil, fmt.Errorf("slug: the SlugOptions of %s need From, the columns that the slug is made of", name)
	}
	for _, column := range slices.Concat([]string{s.To}, s.From, s.Scope) {
		if !s.field(column).IsValid() {
			return nil, fmt.Errorf("slug: %s has no %s column, which its SlugOptions name", name, column)
		}
	}
	if t := s.field(s.To).Type(); t.Kind() != reflect.String && (t.Kind() != reflect.Pointer || t.Elem().Kind() != reflect.String) {
		return nil, fmt.Errorf("slug: the %s of %s must be a string or a *string, not %s", s.To, name, t)
	}

	return s, nil
}

func (s *slugger) field(column string) reflect.Value {
	for _, f := range db.Fields(s.model.Type()) {
		if f.Column == column {
			field, _ := s.model.FieldByIndexErr(f.Index)
			return field
		}
	}

	return reflect.Value{}
}

// value returns what a column holds after a write of values.
func (s *slugger) value(column string, values db.Values) reflect.Value {
	if value, ok := values[column]; ok {
		return reflect.ValueOf(value)
	}

	return s.field(column)
}

// make returns the slug of text, or of the From columns when text is empty.
func (s *slugger) make(text string, values db.Values) (string, error) {
	from := []string{s.To}
	if text == "" {
		from = s.From
		parts := make([]string, len(from))
		for i, column := range from {
			parts[i] = textOf(s.value(column, values))
		}
		text = strings.Join(parts, " ")
	}
	if text = s.clean(text); text == "" {
		return "", &EmptyError{Model: s.model.Type().Name(), From: from}
	}

	return text, nil
}

func (s *slugger) clean(text string) string {
	return s.cfg.make(text, s.Style, s.Separator, s.MaxLength)
}

func stored[M any](ctx context.Context, s *slugger, key any) (string, error) {
	slugs, err := model.Query[M]().WhereEq(keyColumn[M](), key).Pluck[*string](ctx, s.To)
	if err != nil || len(slugs) == 0 || slugs[0] == nil {
		return "", err
	}

	return *slugs[0], nil
}

// madeOf returns the slug that the stored From columns make, without a number.
// The model can have the new ones already.
func madeOf[M any](ctx context.Context, s *slugger, key any) (string, error) {
	rows, err := model.Query[M]().WhereEq(keyColumn[M](), key).Limit(1).Get(ctx)
	if err != nil || len(rows) == 0 {
		return "", err
	}
	old := *s
	old.model = reflect.ValueOf(&rows[0]).Elem()
	text, err := old.make("", nil)
	if empty := (*EmptyError)(nil); errors.As(err, &empty) {
		return "", nil
	}

	return text, err
}

// unique returns text, with a number after it when another row has it. The
// database compares the slugs, because its collation can take two different
// slugs for the same one, as MySQL does with آ and ا.
func unique[M any](ctx context.Context, s *slugger, text string, values db.Values, key any) (string, error) {
	rows := model.Query[M]()
	if key != nil {
		rows = rows.WhereNe(keyColumn[M](), key)
	}
	for _, column := range s.Scope {
		value := s.value(column, values)
		if !value.IsValid() || value.Kind() == reflect.Pointer && value.IsNil() {
			rows = rows.WhereNull(column)
		} else {
			rows = rows.WhereEq(column, value.Interface())
		}
	}

	if taken, err := rows.WhereEq(s.To, text).Exists(ctx); err != nil || !taken {
		return text, err
	}

	// Doubling the number until one is free, and then halving the distance to
	// the last one that is taken, needs about 30 queries for 100,000 rows with
	// one title. The unique index answers each of them, which it can't do for a
	// LIKE in every collation.
	taken := func(n int) (bool, error) {
		return rows.WhereEq(s.To, s.withNumber(text, n)).Exists(ctx)
	}
	last, free := 1, 2
	for {
		is, err := taken(free)
		if err != nil {
			return "", err
		}
		if !is {
			break
		}
		last, free = free, free*2
	}
	for free-last > 1 {
		middle := (last + free) / 2
		is, err := taken(middle)
		if err != nil {
			return "", err
		}
		if is {
			last = middle
		} else {
			free = middle
		}
	}

	return s.withNumber(text, free), nil
}

// withNumber returns text with a number after it, cut to leave room for the
// number.
func (s *slugger) withNumber(text string, n int) string {
	number := s.Separator + strconv.Itoa(n)

	return shorten(text, s.Separator, s.MaxLength-len(number)) + number
}

// isNumbered returns whether withNumber makes slug of text.
func (s *slugger) isNumbered(slug, text string) bool {
	n, err := strconv.Atoi(slug[strings.LastIndex(slug, s.Separator)+1:])

	return err == nil && n > 1 && s.withNumber(text, n) == slug
}

func keyColumn[M any]() string {
	t := reflect.TypeFor[M]()
	if key, err := model.KeyField(t); err == nil {
		for _, f := range db.Fields(t) {
			if slices.Equal(f.Index, key.Index) {
				return f.Column
			}
		}
	}

	return "id"
}

// textOf returns the text of a value, which is empty for nil.
func textOf(v reflect.Value) string {
	for v.Kind() == reflect.Pointer || v.Kind() == reflect.Interface {
		if v.IsNil() {
			return ""
		}
		v = v.Elem()
	}
	if !v.IsValid() {
		return ""
	}

	return fmt.Sprint(v.Interface())
}

func setText(field reflect.Value, text string) {
	if field.Kind() == reflect.Pointer {
		field.Set(reflect.New(field.Type().Elem()))
		field = field.Elem()
	}
	field.SetString(text)
}
