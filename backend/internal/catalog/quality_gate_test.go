package catalog

import (
	"strings"
	"testing"
)

func TestPublicCatalogUsabilityPredicateHidesNonEligibleMidnightEntities(t *testing.T) {
	t.Parallel()
	predicate := publicCatalogUsabilityPredicate("entity", "version")
	for _, fragment := range []string{
		"catalog_entity_usability usability",
		"usability.decision <> 'eligible'",
		"usability.product_id=entity.product_id",
		"usability.build_id=version.build_id",
	} {
		if !strings.Contains(predicate, fragment) {
			t.Fatalf("quality gate predicate is missing %q: %s", fragment, predicate)
		}
	}
	if strings.Contains(predicate, "entity_type <> 'item'") {
		t.Fatal("quality gate must apply to every entity type with a non-eligible decision")
	}
}

func TestPublicCatalogUsabilityPredicateSupportsDistinctAliases(t *testing.T) {
	t.Parallel()
	predicate := publicCatalogUsabilityPredicate("e", "v")
	if !strings.Contains(predicate, "e.product_id") || !strings.Contains(predicate, "v.build_id") {
		t.Fatalf("quality gate did not use supplied aliases: %s", predicate)
	}
}

func TestPublicCatalogUsabilityPredicateFailsClosedForRetailQuests(t *testing.T) {
	t.Parallel()
	predicate := publicCatalogUsabilityPredicate("entity", "version")
	for _, fragment := range []string{
		"entity.entity_type <> 'quest'",
		"entity.product_id <> (SELECT id FROM game_products WHERE slug='wow')",
		"usability.entity_type='quest'",
		"usability.decision='eligible'",
	} {
		if !strings.Contains(predicate, fragment) {
			t.Fatalf("Retail quest fail-closed predicate is missing %q: %s", fragment, predicate)
		}
	}
}

func TestHiddenCurrencyFactsAreNotPlayerText(t *testing.T) {
	entity := Entity{Type: "currency", Description: "тестирование", Localizations: map[string]EntityLocalization{
		"en_US": {ResolvedDescription: "Soul Triats [DNT]"},
	}, Tooltip: &Tooltip{Blocks: []map[string]any{{"type": "description", "text": "testing"}}}}
	appendWorldTooltip(&entity, map[string]any{"currency_category": map[string]any{"Name_lang": "Hidden"}})
	if len(entity.Tooltip.Blocks) != 0 || entity.Description != "" || entity.Localizations["en_US"].ResolvedDescription != "" {
		t.Fatalf("internal text displayed: %+v", entity)
	}
	appendWorldTooltip(&entity, map[string]any{"currency_category": map[string]any{"Name_lang": "Midnight"}})
	if len(entity.Tooltip.Blocks) != 1 {
		t.Fatal("removed a real category")
	}
}

func TestFactionNotesAreNotLore(t *testing.T) {
	for _, text := range []string{"[DNT] Haranir tribe on haronar", "12.0 Z1 Eversong - Main Faction, Paragon", "12.0.5 Ritual Sites - Feature, Paragon", "NPC Faction Only"} {
		if !factionNote.MatchString(text) {
			t.Errorf("unfiltered note: %s", text)
		}
	}
	if factionNote.MatchString("The 12.0 campaign.") || factionNote.MatchString("12 веков назад") {
		t.Fatal("filtered player-facing text")
	}
}
