package catalog

import (
	"strings"
	"testing"
)

func TestBilingualSpellDamage(t *testing.T) {
	for _, sample := range []struct{ en, ru, span string }{
		{"Deals 1,028 Frost damage and slows by 50% for 8 sec.", "Наносит 1052 ед. урона от магии льда и замедляет на 50% на 8 сек.", "1028–1052"},
		{"Take 185 Frost damage.", "Наносит 182 ед. урона от магии льда.", "182–185"},
		{"Take 1,028 Frost damage.", "Наносит 1\u00a0028 ед. урона от магии льда.", ""},
		{"Deals 1,020 Frost damage for 5 sec.", "Наносит 1030 ед. урона за 3 сек.", ""},
		{"Deals 20% damage.", "Наносит 30 ед. урона.", ""},
		{"Deals 10 - 13 damage.", "Наносит 14 ед. урона.", ""},
		{"Deals 10 damage and 15 Fire damage.", "Наносит 14 ед. урона.", ""},
	} {
		en, ru, changed := bilingualDamage(sample.en, sample.ru)
		if sample.span == "" {
			if changed || en != sample.en || ru != sample.ru {
				t.Errorf("modified ambiguous pair: %s %s", en, ru)
			}
		} else if !changed || !strings.Contains(en, sample.span) || !strings.Contains(ru, sample.span) {
			t.Errorf("incorrect pair: %s %s", en, ru)
		}
	}
}

func TestSpellDamageReconciliationKeepsRawDescriptions(t *testing.T) {
	build := int64(100)
	for locale, raw := range map[string]string{"en_US": "Take 185 Frost damage.", "ru_RU": "Наносит 182 ед. урона."} {
		entity := Entity{Product: "wow", Type: "spell", BuildID: &build, Locale: locale, Description: raw, RawDescription: raw, ResolvedDescription: raw,
			Localizations: map[string]EntityLocalization{
				"en_US": {Description: "Take 185 Frost damage.", ResolvedDescription: "Take 185 Frost damage."},
				"ru_RU": {Description: "Наносит 182 ед. урона.", ResolvedDescription: "Наносит 182 ед. урона."},
			}, Tooltip: &Tooltip{PlainText: raw, Blocks: []map[string]any{{"type": "description", "text": raw}}}}
		reconcileSpellValues(&entity)
		if entity.RawDescription != raw || entity.Localizations[locale].Description != raw {
			t.Fatal("overwrote source")
		}
		for _, text := range []string{entity.Description, entity.ResolvedDescription, entity.Localizations[locale].ResolvedDescription, entity.Tooltip.PlainText, entity.Tooltip.Blocks[0]["text"].(string)} {
			if !strings.Contains(text, "182–185") {
				t.Errorf("%s missing shared range: %q", locale, text)
			}
		}
	}
}

func TestBilingualHealing(t *testing.T) {
	const en = "A fast spell that heals an ally for 2,625."
	const ru = "Быстро восполняет союзнику 2567 ед. здоровья."
	a, b, ok := bilingualSpellValues(en, ru)
	if !ok || !strings.Contains(a, "EN 2625 / RU 2567") || !strings.Contains(b, "EN 2625 / RU 2567") {
		t.Fatalf("unlabelled examples: %s %s", a, b)
	}
	for _, pair := range [][2]string{
		{en, "Восполняет 2625 ед. здоровья."},
		{"Heals an ally for 1,528 over 15 sec.", "Восполняет 1560 ед. здоровья за 12 сек."},
		{"Heals an ally for 5% of their health.", "Восполняет союзнику 5 ед. здоровья."},
		{"Heals an ally for 2,625 and heals for 250.", ru},
		{"Hits an enemy for 2,625.", ru},
	} {
		if _, _, changed := bilingualSpellValues(pair[0], pair[1]); changed {
			t.Errorf("changed ambiguous pair: %v", pair)
		}
	}
}
