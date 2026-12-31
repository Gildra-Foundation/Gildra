package catalog

import (
	"context"
	"errors"
	"fmt"
	"strings"
	"testing"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgconn"
)

func TestSummaryHighlightsAreBoundedAndSourceBacked(t *testing.T) {
	t.Parallel()
	requiredLevel, cooldown := 80, 120000
	inventory, school, cast := "Two-Hand", "Fire", "2 sec"
	got := summaryHighlights("en_US", &requiredLevel, &inventory, &school, &cast, &cooldown)
	if len(got) != 3 {
		t.Fatalf("len(highlights) = %d, want 3", len(got))
	}
	if got[0].Key != "required_level" || got[0].Value != "Requires level 80" {
		t.Fatalf("unexpected first highlight: %#v", got[0])
	}
}

func TestSummariesRejectsInvalidItemClassBeforeQuery(t *testing.T) {
	invalid := -1
	_, err := NewService(nil).Summaries(context.Background(), SummaryParams{Limit: 20, ItemClassID: &invalid})
	if err == nil || err.Error() != "itemClassId must be between 0 and 99" {
		t.Fatalf("unexpected validation result: %v", err)
	}
}

func TestSummariesRejectsInvalidDatasetBeforeQuery(t *testing.T) {
	_, err := NewService(nil).Summaries(context.Background(), SummaryParams{Limit: 20, Dataset: "x"})
	if err == nil || err.Error() != "dataset must be between 2 and 64 characters" {
		t.Fatalf("unexpected validation result: %v", err)
	}
}

func TestInventoryTypeSummary(t *testing.T) {
	t.Parallel()
	if got := inventoryTypeSummary("6", "ru_RU"); got != "Пояс" {
		t.Fatalf("inventoryTypeSummary() = %q, want %q", got, "Пояс")
	}
	if got := inventoryTypeSummary("0", "en_US"); got != "" {
		t.Fatalf("inventoryTypeSummary() should hide non-equipment type, got %q", got)
	}
	if got := inventoryTypeSummary("unexpected", "en_US"); got != "" {
		t.Fatalf("inventoryTypeSummary() should hide invalid type, got %q", got)
	}
}

func TestSummaryRankedCursorRoundTrip(t *testing.T) {
	t.Parallel()
	wantID := uuid.MustParse("2ee4ba23-c3f5-49ac-9d40-9d5467e95070")
	wantRank := 8123
	cursor := encodeSummaryCursor(wantID, wantRank, true)
	gotID, gotRank, err := decodeSummaryCursor(cursor, true)
	if err != nil {
		t.Fatal(err)
	}
	if gotID != wantID || gotRank == nil || *gotRank != wantRank {
		t.Fatalf("decodeSummaryCursor() = (%s, %v), want (%s, %d)", gotID, gotRank, wantID, wantRank)
	}
}

func TestSummaryRankedCursorRejectsLegacyCursor(t *testing.T) {
	t.Parallel()
	legacy := encodeCursor(uuid.MustParse("2ee4ba23-c3f5-49ac-9d40-9d5467e95070"))
	if _, _, err := decodeSummaryCursor(legacy, true); err == nil {
		t.Fatal("expected ranked search to reject a legacy cursor")
	}
}

func TestSummaryFilterPathsDeduplicates(t *testing.T) {
	t.Parallel()
	got, err := summaryFilterPaths("classes/mage", []string{"classes/mage", "equipment/head", ""})
	if err != nil {
		t.Fatal(err)
	}
	if len(got) != 2 || got[0] != "classes/mage" || got[1] != "equipment/head" {
		t.Fatalf("summaryFilterPaths() = %#v", got)
	}
}

func TestSummaryFilterPathsRejectsTooMany(t *testing.T) {
	t.Parallel()
	facets := []string{"a", "b", "c", "d", "e", "f", "g", "h", "i"}
	if _, err := summaryFilterPaths("", facets); err == nil {
		t.Fatal("expected too many facets to be rejected")
	}
}

func TestSummaryOrderByUsesIndexFriendlyOrderWithoutSearch(t *testing.T) {
	if got := summaryOrderBy(""); got != "entity.id" {
		t.Fatalf("empty-query order=%q", got)
	}
	if got := summaryOrderBy("frost"); got != "search_match.rank DESC NULLS LAST,entity.id" {
		t.Fatalf("ranked-query order=%q", got)
	}
}

func TestExternalIDsRejectsAmbiguousBatchFilters(t *testing.T) {
	for _, params := range []SummaryParams{
		{ExternalIDs: []int64{1}, Limit: 20},
		{ExternalIDs: []int64{1}, Limit: 100, Query: "sword"},
		{ExternalIDs: []int64{1}, Limit: 100, Category: "equipment"},
		{ExternalIDs: []int64{0}, Limit: 100},
		{ExternalIDs: []int64{10000001}, Limit: 100},
		{ExternalIDs: make([]int64, 101), Limit: 100},
	} {
		if err := validateExternalIDs(params); err == nil {
			t.Fatalf("invalid batch accepted: %+v", params)
		}
	}
	if err := validateExternalIDs(SummaryParams{ExternalIDs: []int64{1, 9999}, Limit: 100}); err != nil {
		t.Fatal(err)
	}
	if strings.Contains(summaryFastQuery, "external_id=ANY") {
		t.Fatal("ordinary queries must retain their existing parameter and index path")
	}
}

func TestFuzzyNamesUseDeliveryOnlyWithinAnItemLevelRange(t *testing.T) {
	minLevel, maxLevel := 20, 80
	for _, p := range []SummaryParams{
		{Type: "spell", MinItemLevel: &minLevel, MaxItemLevel: &maxLevel},
		{Type: "item", MinItemLevel: &minLevel},
		{Type: "item", MaxItemLevel: &maxLevel},
		{Type: "item", Facets: []string{"equipment/slots/hands"}},
		{},
	} {
		if !strings.Contains(p.fuzzyNamesSQL("$8", "$9"), "game_entity_localizations") {
			t.Errorf("unexpected fuzzy search scope %+v", p)
		}
	}
	p := SummaryParams{Type: "item", MinItemLevel: &minLevel, MaxItemLevel: &maxLevel}
	for _, args := range [][2]string{{"$8", "$9"}, {"$5", "$6"}} {
		sql := p.fuzzyNamesSQL(args[0], args[1])
		if !strings.Contains(sql, "catalog_delivery_order") || !strings.Contains(sql, "COALESCE(item_level,-1) BETWEEN "+args[0]+"::int AND "+args[1]+"::int") {
			t.Errorf("level search must match the delivery index: %s", sql)
		}
	}
}

func TestPageSearchTimeoutOnlyExtendsBoundedRetailItemText(t *testing.T) {
	minLevel, maxLevel := 20, 80
	bounded := SummaryParams{Type: "item", Product: "wow", Query: "thunderfury", MinItemLevel: &minLevel, MaxItemLevel: &maxLevel}
	for _, product := range []string{"wow", ""} {
		p := bounded
		p.Product = product
		if got := p.pageSearchTimeout(); got != 12*time.Second {
			t.Errorf("%+v got %s", p, got)
		}
	}
	for _, change := range []func(*SummaryParams){
		func(p *SummaryParams) { p.Product = "wow_classic_hardcore" },
		func(p *SummaryParams) { p.Type = "spell" },
		func(p *SummaryParams) { p.Type = "" },
		func(p *SummaryParams) { p.Query = "  " },
		func(p *SummaryParams) { p.Query = "19019" },
		func(p *SummaryParams) { p.MinItemLevel = nil },
		func(p *SummaryParams) { p.MaxItemLevel = nil },
		func(p *SummaryParams) { *p = SummaryParams{Type: "item", Facets: []string{"equipment/slots/hands"}} },
	} {
		p := bounded
		change(&p)
		if got := p.pageSearchTimeout(); got != 8*time.Second {
			t.Errorf("%+v got %s", p, got)
		}
	}
}

func TestBroadSearchRecoversOneStatementTimeout(t *testing.T) {
	s := NewService(nil)
	ctx := t.Context()
	params := SummaryParams{Query: "fire", Locale: "ru_RU", IncludeTotal: true, Limit: 24}
	timeout := fmt.Errorf("iterate game entity summaries: %w", &pgconn.PgError{
		Code: "57014", Message: "canceling statement due to statement timeout",
	})
	for _, retryErr := range []error{nil, timeout} {
		calls := 0
		err := s.runSearchPage(ctx, params, func(attempt context.Context, budget time.Duration) error {
			calls++
			if calls == 1 {
				if attempt != ctx || budget != 8*time.Second {
					t.Fatalf("unexpected first attempt: %v", budget)
				}
				return timeout
			}
			deadline, ok := attempt.Deadline()
			if !ok || budget != 3*time.Second || time.Until(deadline) > budget {
				t.Fatalf("unbounded retry: %v, %v", budget, deadline)
			}
			return retryErr
		})
		if calls != 2 || err != retryErr {
			t.Fatalf("got %d calls and %v, want 2 and %v", calls, err, retryErr)
		}
	}
}

func TestBroadSearchSkipsUnsafeRetries(t *testing.T) {
	ctx := t.Context()
	expired, cancel := context.WithCancel(ctx)
	cancel()
	short, stop := context.WithTimeout(ctx, time.Second)
	defer stop()
	timeout := &pgconn.PgError{Code: "57014", Message: "canceling statement due to statement timeout"}
	params := SummaryParams{Query: "fire"}
	for _, tc := range []struct {
		name   string
		ctx    context.Context
		params SummaryParams
		err    error
	}{
		{"success", ctx, params, nil},
		{"scan failure", ctx, params, errors.New("bad row")},
		{"user canceled", ctx, params, &pgconn.PgError{Code: "57014", Message: "canceling statement due to user request"}},
		{"connection gone", expired, params, timeout},
		{"short deadline", short, params, timeout},
		{"filtered search", ctx, SummaryParams{Query: "fire", Type: "item"}, timeout},
		{"empty query", ctx, SummaryParams{}, timeout},
		{"busy", ctx, params, timeout},
	} {
		t.Run(tc.name, func(t *testing.T) {
			s := NewService(nil)
			if tc.name == "busy" {
				s.searchRetry.Lock()
				defer s.searchRetry.Unlock()
			}
			calls := 0
			err := s.runSearchPage(tc.ctx, tc.params, func(context.Context, time.Duration) error {
				calls++
				return tc.err
			})
			if calls != 1 || err != tc.err {
				t.Fatalf("got %d calls and %v, want 1 and %v", calls, err, tc.err)
			}
		})
	}
}
