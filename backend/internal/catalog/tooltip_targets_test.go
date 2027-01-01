package catalog

import "testing"

func TestSpellTriggerReferences(t *testing.T) {
	effect := func(id any) any {
		return map[string]any{"attributes": map[string]any{"trigger_spell_id": id}}
	}
	attrs := map[string]any{"trigger_spell_id": float64(1289059)}
	refs := spellTriggerReferences([]map[string]any{
		{"type": "spell_effects", "entries": []any{effect("1289059"), effect(0), nil, map[string]any{"attributes": attrs}}},
		{"type": "talent_spells", "entries": []any{map[string]any{"effects": []any{effect(22), effect(1289059)}}}},
		{"type": "unrelated", "entries": []any{effect(77)}},
	})
	if len(refs) != 2 || len(refs[1289059]) != 3 || len(refs[22]) != 1 {
		t.Fatalf("unexpected triggers: %v", refs)
	}
	for _, target := range refs[1289059] {
		target["trigger_entity_id"] = "linked"
	}
	if attrs["trigger_entity_id"] != "linked" {
		t.Fatal("references must point at the tooltip's own effect attributes")
	}
}
