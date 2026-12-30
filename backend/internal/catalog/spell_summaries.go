package catalog

import (
	"context"
	"fmt"
	"strconv"

	"github.com/google/uuid"
)

// Resolve only the page of published spells and PvP talents. Owner rows may come from
// several imports; identical owners from different sources are one label.
func (s *Service) resolveSpellSummaries(ctx context.Context, cards []CardSummary) error {
	byID := make(map[uuid.UUID]*CardSummary)
	var ids []uuid.UUID
	for i := range cards {
		if cards[i].Type == "spell" || cards[i].Type == "pvp_talent" {
			byID[cards[i].ID] = &cards[i]
			ids = append(ids, cards[i].ID)
		}
	}
	if len(ids) == 0 {
		return nil
	}
	rows, err := s.postgres.Query(ctx, `
 SELECT e.id, v.build_id, spell.max_range, COALESCE(en.description,''), COALESCE(ru.description,''),
  CASE WHEN e.entity_type='pvp_talent' THEN ARRAY(
   SELECT (sv.payload #>> '{db2,ClassID}')::bigint
   FROM game_entities spec JOIN game_entity_versions sv ON sv.id=spec.published_version_id
   WHERE spec.product_id=e.product_id AND spec.entity_type='specialization' AND spec.deleted_at IS NULL
    AND spec.external_id=NULLIF(v.payload #>> '{db2,SpecID}','')::bigint AND sv.build_id=v.build_id
    AND sv.payload #>> '{db2,ClassID}' ~ '^[1-9][0-9]*$')
   ELSE ARRAY(SELECT DISTINCT o.owner_id FROM catalog_spell_owners o
    WHERE o.spell_version_id=v.id AND o.owner_type='class' ORDER BY 1) END,
  CASE WHEN e.entity_type='pvp_talent' THEN ARRAY(
   SELECT (v.payload #>> '{db2,SpecID}')::bigint WHERE v.payload #>> '{db2,SpecID}' ~ '^[1-9][0-9]*$')
   ELSE ARRAY(SELECT DISTINCT o.owner_id FROM catalog_spell_owners o
    WHERE o.spell_version_id=v.id AND o.owner_type='specialization' ORDER BY 1) END,
  ARRAY(SELECT DISTINCT entry->>'name' FROM jsonb_array_elements(tooltip.blocks) block,
   LATERAL jsonb_array_elements(CASE WHEN block->>'type'='spell_owners' THEN block->'entries' END) entry
   WHERE entry->>'owner_type' IN ('race','profession') AND entry->>'name'<>'' ORDER BY 1)
 FROM game_entities e JOIN game_entity_versions v ON v.id=e.published_version_id
 LEFT JOIN game_entity_localizations en ON en.version_id=v.id AND en.locale='en_US'
 LEFT JOIN game_entity_localizations ru ON ru.version_id=v.id AND ru.locale='ru_RU'
 LEFT JOIN catalog_spells spell ON spell.version_id=v.id
 LEFT JOIN catalog_entity_tooltips tooltip ON tooltip.version_id=v.id AND tooltip.locale=$2
 WHERE e.id=ANY($1::uuid[])`, ids, cards[0].Locale)
	if err != nil {
		return fmt.Errorf("load spell summary owners: %w", err)
	}
	defer rows.Close()
	for rows.Next() {
		var id uuid.UUID
		var build int64
		var yards *float64
		var en, ru string
		var classes, specs []int64
		var sources []string
		if err := rows.Scan(&id, &build, &yards, &en, &ru, &classes, &specs, &sources); err != nil {
			return err
		}
		card := byID[id]
		if card.BuildID == nil || *card.BuildID != build {
			continue
		}
		if card.Type == "spell" && card.Product == "wow" && card.Description != "" {
			if english, russian, changed := bilingualSpellValues(en, ru); changed {
				if card.Locale == "ru_RU" {
					card.Description = russian
				} else {
					card.Description = english
				}
			}
		}
		add := func(key, value string) { card.Highlights = append(card.Highlights, Highlight{Key: key, Value: value}) }
		for _, class := range classes {
			add("class_id", strconv.FormatInt(class, 10))
		}
		for _, spec := range specs {
			add("specialization_id", strconv.FormatInt(spec, 10))
		}
		for _, source := range sources {
			add("spell_source", source)
		}
		if yards != nil && *yards > 0 {
			add("range_yards", strconv.FormatFloat(*yards, 'f', -1, 64))
		}
	}
	return rows.Err()
}
