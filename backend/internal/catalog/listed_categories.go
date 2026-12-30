package catalog

import (
	"context"
	"fmt"
)

// Achievement and currency categories are a small, bounded facet set. Count the published
// assignments in one query using the requested locale and the list's exact
// visibility gates. The legacy category cache is RU-only and has older gates.
func (s *Service) listedCategories(ctx context.Context, product, entityType, locale string) ([]Category, error) {
	rows, err := s.postgres.Query(ctx, `WITH RECURSIVE categories AS MATERIALIZED (
 SELECT c.* FROM catalog_categories c JOIN game_products p ON p.id=c.product_id
 WHERE p.slug=$1 AND c.entity_type=$3
 ), descendants AS (
 SELECT id ancestor,id descendant FROM categories
 UNION
 SELECT d.ancestor,c.id FROM descendants d JOIN categories c ON c.parent_id=d.descendant
 ), visible AS MATERIALIZED (
 SELECT assignment.category_id,e.id,
 CASE WHEN c.entity_type='currency' AND c.facet='category' THEN (
   SELECT NULLIF(btrim(db2.payload->>'Name_lang'),'') FROM catalog_db2_rows db2
   WHERE db2.build_id=v.build_id AND db2.locale=$2 AND db2.table_name='CurrencyCategory'
     AND db2.row_id=CASE WHEN v.payload #>> '{db2,CategoryID}' ~ '^[0-9]+$'
       THEN (v.payload #>> '{db2,CategoryID}')::bigint END
 ) END category_name,
 CASE WHEN c.entity_type='currency' AND c.facet='category' THEN
   COALESCE(NULLIF(l.name,''),fallback.name) END example
 FROM categories c JOIN game_entity_categories assignment ON assignment.category_id=c.id
 JOIN game_entities e ON e.published_version_id=assignment.version_id AND e.product_id=c.product_id
 AND e.entity_type=c.entity_type AND e.deleted_at IS NULL
 JOIN game_entity_versions v ON v.id=assignment.version_id
 LEFT JOIN game_entity_localizations l ON l.version_id=v.id AND l.locale=$2
 LEFT JOIN game_entity_localizations fallback ON fallback.version_id=v.id AND fallback.locale='en_US'
 WHERE true `+publicCatalogDisplayNamePredicate("l", "fallback")+listedRecordPredicate("e", "v", "l", "fallback")+`
 ), counts AS (
 SELECT d.ancestor,count(DISTINCT visible.id) entity_count,
 COALESCE(min(visible.category_name),min(visible.example)) currency_name FROM descendants d
 JOIN visible ON visible.category_id=d.descendant GROUP BY d.ancestor
 )
 SELECT c.id,c.entity_type,c.facet,c.slug,c.path,COALESCE(parent.path,''),
 COALESCE(CASE WHEN c.facet='category' THEN counts.currency_name END,NULLIF(l.name,''),fallback.name,c.slug),COALESCE(NULLIF(l.description,''),fallback.description,''),counts.entity_count,c.sort_order
 FROM categories c JOIN counts ON counts.ancestor=c.id
 LEFT JOIN categories parent ON parent.id=c.parent_id
 LEFT JOIN catalog_category_localizations l ON l.category_id=c.id AND l.locale=$2
 LEFT JOIN catalog_category_localizations fallback ON fallback.category_id=c.id AND fallback.locale='en_US'
 ORDER BY c.path,c.sort_order,c.id`, product, normalizeLocale(locale), entityType)
	if err != nil {
		return nil, fmt.Errorf("list %s categories: %w", entityType, err)
	}
	defer rows.Close()
	result := make([]Category, 0, 256)
	for rows.Next() {
		var c Category
		if err := rows.Scan(&c.ID, &c.Type, &c.Facet, &c.Slug, &c.Path, &c.ParentPath, &c.Name, &c.Description, &c.Count, &c.SortOrder); err != nil {
			return nil, err
		}
		result = append(result, c)
	}
	return result, rows.Err()
}
