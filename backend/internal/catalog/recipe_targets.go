package catalog

import (
	"context"
	"strconv"
)

// Recipe descriptions reference taught spells by name token. Currency costs
// have only game IDs. Resolve both together, using the same product, build and
// publication checks as the record pages the links open.
func (s *Service) enrichRecipeTargets(ctx context.Context, entity *Entity) error {
	if entity.Type != "recipe" || entity.Tooltip == nil || entity.BuildID == nil {
		return nil
	}
	var spells, currencies []int64
	costs := map[int64][]map[string]any{}
	for _, match := range spellNameToken.FindAllStringSubmatch(entity.RawDescription, -1) {
		if id, err := strconv.ParseInt(match[1], 10, 64); err == nil {
			spells = append(spells, id)
		}
	}
	for _, block := range entity.Tooltip.Blocks {
		if block["type"] != "recipe_info" {
			continue
		}
		entries, _ := block["currencies"].([]any)
		for _, entry := range entries {
			cost, ok := entry.(map[string]any)
			if !ok {
				continue
			}
			id := int64Value(cost["external_id"])
			currencies = append(currencies, id)
			costs[id] = append(costs[id], cost)
		}
	}
	if len(spells)+len(currencies) == 0 {
		return nil
	}
	rows, err := s.postgres.Query(ctx, `SELECT e.entity_type,e.external_id,e.id::text,
 COALESCE(NULLIF(l.name,''),fallback.name),COALESCE(NULLIF(l.slug,''),NULLIF(fallback.slug,''),e.canonical_slug)
 FROM game_products p JOIN game_entities e ON e.product_id=p.id
 JOIN game_entity_versions v ON v.id=e.published_version_id AND v.build_id=$2
 LEFT JOIN game_entity_localizations l ON l.version_id=v.id AND l.locale=$3
 LEFT JOIN game_entity_localizations fallback ON fallback.version_id=v.id AND fallback.locale='en_US'
 WHERE p.slug=$1 AND e.deleted_at IS NULL
 AND ((e.entity_type='spell' AND e.external_id=ANY($4::bigint[]))
 OR (e.entity_type='currency' AND e.external_id=ANY($5::bigint[])))
 `+publicCatalogDisplayNamePredicate("l", "fallback")+publicCatalogUsabilityPredicate("e", "v"), entity.Product, *entity.BuildID, entity.Locale, spells, currencies)
	if err != nil {
		return err
	}
	defer rows.Close()
	var mentions []map[string]any
	for rows.Next() {
		var kind, id, name, slug string
		var externalID int64
		if err := rows.Scan(&kind, &externalID, &id, &name, &slug); err != nil {
			return err
		}
		if kind == "spell" {
			mentions = append(mentions, map[string]any{"text": name, "entity_id": id, "entity_type": kind, "external_id": externalID, "slug": slug})
		} else {
			for _, cost := range costs[externalID] {
				cost["name"], cost["entity_id"], cost["slug"] = name, id, slug
			}
		}
	}
	if len(mentions) > 0 {
		entity.Tooltip.Blocks = append(entity.Tooltip.Blocks, map[string]any{"type": "description_mentions", "entries": mentions})
	}
	return rows.Err()
}
