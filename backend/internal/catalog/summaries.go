package catalog

import (
	"context"
	"encoding/base64"
	"errors"
	"fmt"
	"strconv"
	"strings"
	"time"

	"github.com/Gildra-Foundation/Gildra/backend/internal/itemquality"
	"github.com/Gildra-Foundation/Gildra/backend/internal/itemslot"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
)

type Highlight struct {
	Key   string
	Value string
}

type CardSummary struct {
	ID             uuid.UUID
	Product        string
	Type           string
	ExternalID     int64
	Slug           string
	Locale         string
	LocaleFallback bool
	Name           string
	Description    string
	IconName       *string
	IconURL        *string
	Quality        *int
	ItemLevel      *int
	RequiredLevel  *int
	InventoryType  *string
	BuildID        *int64
	UpdatedAt      time.Time
	Highlights     []Highlight
	SearchRank     int
}

type SummaryParams struct {
	Sort        string
	Expansion   string
	ExternalIDs []int64
	Product     string
	Type        string
	Locale      string
	Query       string
	Dataset     string
	Category    string
	Facets      []string
	ItemClassID *int
	// ItemSubclassIDs and ExcludedItemSubclassIDs narrow ItemClassID; they
	// come only from a public dataset definition (nil means no restriction).
	ItemSubclassIDs         []int32
	ExcludedItemSubclassIDs []int32
	MinItemLevel            *int
	MaxItemLevel            *int
	MinRequiredLevel        *int
	MaxRequiredLevel        *int
	Cursor                  string
	Limit                   int
	IncludeTotal            bool
}

type SummaryPage struct {
	Entities   []CardSummary
	NextCursor string
	HasMore    bool
	Total      *int64
}

var summaryFastQuery = `
	SELECT entity.id,$1::text,entity.entity_type,entity.external_id,
		COALESCE(NULLIF(localized.slug,''),NULLIF(fallback.slug,''),entity.canonical_slug),$4::text,
		(localized.version_id IS NULL OR NULLIF(localized.name,'') IS NULL) AS locale_fallback,
		COALESCE(NULLIF(localized.name,''),fallback.name,''),
		CASE WHEN COALESCE(NULLIF(localized.description,''),fallback.description,'') ~ '\$(?:@spell(?:desc|name)|[?A-Za-z{]|[0-9]+[A-Za-z])' THEN ''
			ELSE COALESCE(NULLIF(localized.description,''),fallback.description,'') END,
		COALESCE(source_icon.icon_name,direct_icon.icon_name,db2_icon.icon_name,
			NULLIF(version.payload #>> '{raidbots,icon}',''),NULLIF(version.payload #>> '{raidbots,spellIcon}','')),
		` + itemquality.SQL("item.quality") + `,
		item.item_level,version.build_id,entity.updated_at,
		item.required_level,item.inventory_type,spell.school,spell.cast_time,spell.cooldown_ms,0
	FROM game_entities entity
	JOIN game_entity_versions version ON version.id=entity.published_version_id
	LEFT JOIN game_entity_localizations localized ON localized.version_id=version.id AND localized.locale=$4
	LEFT JOIN game_entity_localizations fallback ON fallback.version_id=version.id AND fallback.locale='en_US'
	LEFT JOIN catalog_items item ON item.version_id=version.id
	LEFT JOIN catalog_spells spell ON spell.version_id=version.id
	LEFT JOIN catalog_entity_icons source_icon ON source_icon.build_id=version.build_id
		AND source_icon.entity_type=entity.entity_type AND source_icon.external_id=entity.external_id
	LEFT JOIN catalog_file_assets direct_icon ON direct_icon.file_data_id=CASE
		WHEN version.payload->>'icon_file_data_id' ~ '^[0-9]+$' THEN (version.payload->>'icon_file_data_id')::bigint END
	LEFT JOIN catalog_file_assets db2_icon ON db2_icon.file_data_id=CASE
		WHEN COALESCE(version.payload #>> '{db2,InventoryIconFileID}',version.payload #>> '{db2,IconFileID}',
			version.payload #>> '{db2,IconFileDataID}',version.payload #>> '{db2,SpellIconFileID}') ~ '^[0-9]+$'
		THEN COALESCE(version.payload #>> '{db2,InventoryIconFileID}',version.payload #>> '{db2,IconFileID}',
			version.payload #>> '{db2,IconFileDataID}',version.payload #>> '{db2,SpellIconFileID}')::bigint END
	WHERE entity.deleted_at IS NULL
		AND entity.product_id=(SELECT id FROM game_products WHERE slug=$1)
		` + publicCatalogDisplayNamePredicate("localized", "fallback") + `
		` + listedRecordPredicate("entity", "version", "localized", "fallback") + `
		AND ($2='' OR entity.entity_type=$2)
		AND ($6::int IS NULL OR item.item_level >= $6)
		AND ($7::int IS NULL OR item.item_level <= $7)
		AND ($8::int IS NULL OR item.required_level >= $8)
		AND ($9::int IS NULL OR item.required_level <= $9)
		AND ($10::int IS NULL OR item.item_class_id=$10)
		AND ($11::int[] IS NULL OR item.item_subclass_id=ANY($11::int[]))
		AND (item.item_subclass_id IS NULL OR item.item_subclass_id<>ALL(COALESCE($12::int[],'{}')))
		AND entity.id>$3
	ORDER BY entity.id LIMIT $5`

func (s *Service) Summaries(ctx context.Context, params SummaryParams) (SummaryPage, error) {
	page, err := s.summaryPage(ctx, params)
	if err != nil {
		return SummaryPage{}, err
	}
	for i := range page.Entities {
		card := &page.Entities[i]
		if card.Type == "faction" && factionNote.MatchString(card.Description) {
			card.Description = ""
		}
	}
	if err := s.resolveMapSummaries(ctx, page.Entities); err != nil {
		return SummaryPage{}, err
	}
	if err := s.resolveSpellSummaries(ctx, page.Entities); err != nil {
		return SummaryPage{}, err
	}
	return page, nil
}

func (s *Service) summaryPage(ctx context.Context, params SummaryParams) (SummaryPage, error) {
	if err := validateSummarySort(params.Sort); err != nil {
		return SummaryPage{}, err
	}
	if err := validateExpansion(params.Product, params.Expansion); err != nil {
		return SummaryPage{}, err
	}
	if len(params.ExternalIDs) > 0 {
		if err := validateExternalIDs(params); err != nil {
			return SummaryPage{}, err
		}
		params.IncludeTotal = false
	}

	if params.Limit < 1 || params.Limit > 100 {
		return SummaryPage{}, invalidRequest("limit must be between 1 and 100")
	}
	if params.MinItemLevel != nil && (*params.MinItemLevel < 0 || *params.MinItemLevel > 9999) || params.MaxItemLevel != nil && (*params.MaxItemLevel < 0 || *params.MaxItemLevel > 9999) {
		return SummaryPage{}, invalidRequest("item level must be between 0 and 9999")
	}
	if params.MinItemLevel != nil && params.MaxItemLevel != nil && *params.MinItemLevel > *params.MaxItemLevel {
		return SummaryPage{}, invalidRequest("minItemLevel must not exceed maxItemLevel")
	}
	dataset := strings.TrimSpace(params.Dataset)
	datasetTotalCached := params.Expansion == "" && dataset != "" && strings.TrimSpace(params.Query) == "" && strings.TrimSpace(params.Category) == "" && len(params.Facets) == 0 && params.ItemClassID == nil && params.MinItemLevel == nil && params.MaxItemLevel == nil && params.MinRequiredLevel == nil && params.MaxRequiredLevel == nil
	if dataset != "" {
		if len(dataset) < 2 || len(dataset) > 64 {
			return SummaryPage{}, invalidRequest("dataset must be between 2 and 64 characters")
		}
		var datasetType, datasetCategory, datasetOrder string
		var datasetItemClass *int
		var datasetSubclasses, datasetExcludedSubclasses []int32
		err := s.postgres.QueryRow(ctx, `
			SELECT entity_type,category_path,item_class_id,item_subclass_ids,excluded_item_subclass_ids,default_order
			FROM catalog_library_dataset_definitions
			WHERE slug=$1 AND is_public`, dataset).Scan(&datasetType, &datasetCategory, &datasetItemClass,
			&datasetSubclasses, &datasetExcludedSubclasses, &datasetOrder)
		if errors.Is(err, pgx.ErrNoRows) {
			return SummaryPage{}, invalidRequest("dataset is not public")
		}
		if err != nil {
			return SummaryPage{}, fmt.Errorf("resolve public dataset: %w", err)
		}
		if params.Type != "" && strings.TrimSpace(params.Type) != datasetType {
			return SummaryPage{}, invalidRequest("dataset conflicts with the requested entity type")
		}
		if params.ItemClassID != nil && datasetItemClass != nil && *params.ItemClassID != *datasetItemClass {
			return SummaryPage{}, invalidRequest("dataset conflicts with the requested item class")
		}
		if params.Sort == "" {
			params.Sort = datasetOrder
		}
		params.Type = datasetType
		params.Dataset = dataset
		if datasetItemClass != nil {
			params.ItemClassID = datasetItemClass
			params.ItemSubclassIDs = datasetSubclasses
			params.ExcludedItemSubclassIDs = datasetExcludedSubclasses
		} else if datasetCategory != "" {
			params.Facets = append(params.Facets, datasetCategory)
		}
	}
	filterPaths, err := summaryFilterPaths(params.Category, params.Facets)
	if err != nil {
		return SummaryPage{}, err
	}
	if err := validateSummaryOrderingScope(params); err != nil {
		return SummaryPage{}, err
	}
	ordered := summaryUsesOrdering(params)
	cursorID, cursorRank := uuid.Nil, (*int)(nil)
	if !ordered {
		cursorID, cursorRank, err = decodeSummaryCursor(params.Cursor, strings.TrimSpace(params.Query) != "")
	}
	if err != nil {
		return SummaryPage{}, err
	}
	if params.MinRequiredLevel != nil && (*params.MinRequiredLevel < 0 || *params.MinRequiredLevel > 9999) || params.MaxRequiredLevel != nil && (*params.MaxRequiredLevel < 0 || *params.MaxRequiredLevel > 9999) {
		return SummaryPage{}, invalidRequest("required level must be between 0 and 9999")
	}
	if params.MinRequiredLevel != nil && params.MaxRequiredLevel != nil && *params.MinRequiredLevel > *params.MaxRequiredLevel {
		return SummaryPage{}, invalidRequest("minRequiredLevel must not exceed maxRequiredLevel")
	}
	if params.ItemClassID != nil && (*params.ItemClassID < 0 || *params.ItemClassID > 99) {
		return SummaryPage{}, invalidRequest("itemClassId must be between 0 and 99")
	}
	product := strings.TrimSpace(params.Product)
	if product == "" {
		product = "wow"
	}
	// An unfiltered dataset total is read from catalog_library_dataset_stats:
	// since migration 00177 that projection applies the same membership,
	// display-name and usability predicates as this query, and an exact count
	// of a whole item class does not finish inside totalCountWait.
	locale := normalizeLocale(params.Locale)
	var total *int64
	if params.IncludeTotal {
		// A total that is not ready inside totalCountWait is left out: the
		// field is optional and an exact count must not hold the page.
		value, ok := s.totals.lookup(ctx, summaryTotalKey(params, product, locale, datasetTotalCached), totalCountWait, func(ctx context.Context) (int64, error) {
			if datasetTotalCached {
				total, cached, err := s.datasetSummaryCount(ctx, dataset, product, locale)
				if err != nil || cached {
					return total, err
				}
			}
			return s.summaryCount(ctx, params, product, locale)
		})
		if ok {
			total = &value
		}
	}

	if ordered {
		return s.orderedSummaries(ctx, params, product, locale, filterPaths, total)
	}
	query := strings.TrimSpace(params.Query)
	categories, inventory := itemslot.SplitFilters(strings.TrimSpace(params.Type), filterPaths)
	summaryQuery := `
		WITH RECURSIVE ` + searchPageCandidatesSQL("$5", params.fuzzyNamesSQL("$8", "$9"), narrowSearchSQL("$8", "$9", "$10", "$11", "$13", "$14", "$15"), len(filterPaths) > 0 || params.Expansion != "") + `
		), requested_paths(path) AS (
			SELECT unnest($7::text[])
		), selected_categories(root_path,id) AS (
			SELECT requested.path,category.id
			FROM requested_paths requested
			JOIN catalog_categories category ON category.path=requested.path
			JOIN game_products product ON product.id=category.product_id
			WHERE product.slug=$1 AND category.entity_type=$2
			UNION ALL
			SELECT selected.root_path,child.id FROM catalog_categories child
			JOIN selected_categories selected ON child.parent_id=selected.id
		), page AS MATERIALIZED (
			-- Filter, rank and cut the page first: a search can match thousands
			-- of entities, and the description, spell and icon columns below
			-- (the icon lookups read the version payload) are only needed for
			-- the page itself.
			SELECT entity.id,COALESCE(search_match.rank,0) AS search_rank
			FROM game_entities entity
			JOIN game_products product ON product.id=entity.product_id
			JOIN game_entity_versions version ON version.id=entity.published_version_id
			LEFT JOIN game_entity_localizations localized ON localized.version_id=version.id AND localized.locale=$4
			LEFT JOIN game_entity_localizations fallback ON fallback.version_id=version.id AND fallback.locale='en_US'
			LEFT JOIN search_candidates search_match ON search_match.version_id=version.id

			LEFT JOIN catalog_items item ON item.version_id=version.id
			WHERE entity.deleted_at IS NULL AND product.slug=$1
				` + publicCatalogDisplayNamePredicate("localized", "fallback") + `
				` + listedRecordPredicate("entity", "version", "localized", "fallback") + expansionPredicate(params.Expansion, "entity", "version", "$16") + " AND $16::text IS NOT NULL " + `
				AND ($2='' OR entity.entity_type=$2)
				AND NOT EXISTS (SELECT 1 FROM requested_paths requested WHERE NOT EXISTS (
 SELECT 1 FROM game_entity_categories assignment JOIN selected_categories selected ON selected.id=assignment.category_id
 WHERE assignment.version_id=version.id AND selected.root_path=requested.path))
				AND ($17::text[] IS NULL OR upper(btrim(item.inventory_type))=ANY($17))
				AND ($8::int IS NULL OR item.item_level >= $8)
				AND ($9::int IS NULL OR item.item_level <= $9)
				AND ($10::int IS NULL OR item.required_level >= $10)
				AND ($11::int IS NULL OR item.required_level <= $11)
				AND ($13::int IS NULL OR item.item_class_id=$13)
				AND ($14::int[] IS NULL OR item.item_subclass_id=ANY($14::int[]))
				AND (item.item_subclass_id IS NULL OR item.item_subclass_id<>ALL(COALESCE($15::int[],'{}')))
				AND ($5='' OR search_match.rank>0)
				AND (($5='' AND entity.id>$3) OR ($5<>'' AND ($12::int IS NULL OR search_match.rank<$12 OR (search_match.rank=$12 AND entity.id>$3))))
			ORDER BY ` + summaryOrderBy(query) + ` LIMIT $6
		)
		SELECT entity.id,product.slug,entity.entity_type,entity.external_id,
			COALESCE(NULLIF(localized.slug,''),NULLIF(fallback.slug,''),entity.canonical_slug),$4::text,
			(localized.version_id IS NULL OR NULLIF(localized.name,'') IS NULL) AS locale_fallback,
			COALESCE(NULLIF(localized.name,''),fallback.name,''),
		CASE WHEN COALESCE(NULLIF(localized.description,''),fallback.description,'') ~ '\$(?:@spell(?:desc|name)|[?A-Za-z{]|[0-9]+[A-Za-z])' THEN ''
			ELSE COALESCE(NULLIF(localized.description,''),fallback.description,'') END,
			COALESCE(source_icon.icon_name,direct_icon.icon_name,db2_icon.icon_name,
				NULLIF(version.payload #>> '{raidbots,icon}',''),NULLIF(version.payload #>> '{raidbots,spellIcon}','')),
			` + itemquality.SQL("item.quality") + `,
			item.item_level,version.build_id,entity.updated_at,
			item.required_level,item.inventory_type,spell.school,spell.cast_time,spell.cooldown_ms,page.search_rank
		FROM page
		JOIN game_entities entity ON entity.id=page.id
		JOIN game_products product ON product.id=entity.product_id
		JOIN game_entity_versions version ON version.id=entity.published_version_id
		LEFT JOIN game_entity_localizations localized ON localized.version_id=version.id AND localized.locale=$4
		LEFT JOIN game_entity_localizations fallback ON fallback.version_id=version.id AND fallback.locale='en_US'
		LEFT JOIN catalog_items item ON item.version_id=version.id
		LEFT JOIN catalog_spells spell ON spell.version_id=version.id
		LEFT JOIN catalog_entity_icons source_icon ON source_icon.build_id=version.build_id
			AND source_icon.entity_type=entity.entity_type AND source_icon.external_id=entity.external_id
		LEFT JOIN catalog_file_assets direct_icon ON direct_icon.file_data_id=CASE
			WHEN version.payload->>'icon_file_data_id' ~ '^[0-9]+$' THEN (version.payload->>'icon_file_data_id')::bigint END
		LEFT JOIN catalog_file_assets db2_icon ON db2_icon.file_data_id=CASE
			WHEN COALESCE(version.payload #>> '{db2,InventoryIconFileID}',version.payload #>> '{db2,IconFileID}',
				version.payload #>> '{db2,IconFileDataID}',version.payload #>> '{db2,SpellIconFileID}') ~ '^[0-9]+$'
			THEN COALESCE(version.payload #>> '{db2,InventoryIconFileID}',version.payload #>> '{db2,IconFileID}',
				version.payload #>> '{db2,IconFileDataID}',version.payload #>> '{db2,SpellIconFileID}')::bigint END
		ORDER BY ` + summaryPageOrderBy(query)
	queryArgs := []any{product, strings.TrimSpace(params.Type), cursorID, locale,
		query, params.Limit + 1, categories, params.MinItemLevel, params.MaxItemLevel,
		params.MinRequiredLevel, params.MaxRequiredLevel, cursorRank, params.ItemClassID,
		params.ItemSubclassIDs, params.ExcludedItemSubclassIDs, params.Expansion, inventory}
	entities := make([]CardSummary, 0, params.Limit+1)
	scan := func(rows pgx.Rows) error {
		defer rows.Close()
		for rows.Next() {
			var entity CardSummary
			var requiredLevel *int
			var inventoryType, school, castTime *string
			var cooldown *int
			if err := rows.Scan(&entity.ID, &entity.Product, &entity.Type, &entity.ExternalID, &entity.Slug,
				&entity.Locale, &entity.LocaleFallback, &entity.Name, &entity.Description, &entity.IconName,
				&entity.Quality, &entity.ItemLevel, &entity.BuildID, &entity.UpdatedAt, &requiredLevel,
				&inventoryType, &school, &castTime, &cooldown, &entity.SearchRank); err != nil {
				return fmt.Errorf("scan game entity summary: %w", err)
			}
			entity.RequiredLevel = requiredLevel
			entity.InventoryType = inventoryType
			entity.Highlights = summaryHighlights(locale, requiredLevel, inventoryType, school, castTime, cooldown)
			entities = append(entities, entity)
		}
		if err := rows.Err(); err != nil {
			return fmt.Errorf("iterate game entity summaries: %w", err)
		}
		return nil
	}
	if query == "" && len(filterPaths) == 0 {
		queryText := strings.Replace(summaryFastQuery, "WHERE entity.deleted_at IS NULL", "WHERE entity.deleted_at IS NULL"+expansionPredicate(params.Expansion, "entity", "version", "$13")+" AND $13::text IS NOT NULL ", 1)
		args := []any{product, strings.TrimSpace(params.Type), cursorID, locale,
			params.Limit + 1, params.MinItemLevel, params.MaxItemLevel, params.MinRequiredLevel, params.MaxRequiredLevel, params.ItemClassID,
			params.ItemSubclassIDs, params.ExcludedItemSubclassIDs, params.Expansion}
		if len(params.ExternalIDs) > 0 {
			queryText = strings.Replace(queryText, "AND entity.id>$3", "AND entity.external_id=ANY($14::bigint[]) AND entity.id>$3", 1)
			args = append(args, params.ExternalIDs)
		}
		rows, queryErr := s.postgres.Query(ctx, queryText, args...)
		if queryErr != nil {
			return SummaryPage{}, fmt.Errorf("list game entity summaries: %w", queryErr)
		}
		// Assign the outer err: a scan or iteration failure must fail the
		// request instead of returning a silently truncated page.
		err = scan(rows)
	} else {
		err = s.runSearchPage(ctx, params, func(attempt context.Context, timeout time.Duration) error {
			// A timed-out statement may already have streamed part of the page.
			entities = entities[:0]
			return s.inSearchTransactionWithTimeout(attempt, timeout, func(tx pgx.Tx) error {
				rows, err := tx.Query(attempt, summaryQuery, queryArgs...)
				if err != nil {
					return fmt.Errorf("list game entity summaries: %w", err)
				}
				return scan(rows)
			})
		})
	}
	if err != nil {
		return SummaryPage{}, err
	}
	iconURLs, err := s.cachedIconURLs(ctx, cardSummaryIDs(entities))
	if err != nil {
		return SummaryPage{}, err
	}
	for index := range entities {
		if value, ok := iconURLs[entities[index].ID]; ok {
			entities[index].IconURL = &value
		}
	}
	hasMore := len(entities) > params.Limit
	if hasMore {
		entities = entities[:params.Limit]
	}
	nextCursor := ""
	if hasMore && len(entities) > 0 {
		last := entities[len(entities)-1]
		nextCursor = encodeSummaryCursor(last.ID, last.SearchRank, strings.TrimSpace(params.Query) != "")
	}
	if err := s.resolveItemSummaries(ctx, entities); err != nil {
		return SummaryPage{}, err
	}
	return SummaryPage{Entities: entities, NextCursor: nextCursor, HasMore: hasMore, Total: total}, nil
}

// summaryPageOrderBy repeats summaryOrderBy over the page CTE of the summary query.
func summaryPageOrderBy(query string) string {
	if query == "" {
		return "entity.id"
	}
	return "page.search_rank DESC,entity.id"
}

func summaryOrderBy(query string) string {
	if query == "" {
		return "entity.id"
	}
	return "search_match.rank DESC NULLS LAST,entity.id"
}

func cardSummaryIDs(entities []CardSummary) []uuid.UUID {
	ids := make([]uuid.UUID, 0, len(entities))
	for _, entity := range entities {
		ids = append(ids, entity.ID)
	}
	return ids
}

// datasetSummaryCount reads a dataset total from the library projection. It
// reports cached=false when the projection has no row yet or predates the
// dataset definition, so the caller counts exactly instead of serving a stale
// denominator.
func (s *Service) datasetSummaryCount(ctx context.Context, dataset, product, locale string) (total int64, cached bool, err error) {
	err = s.postgres.QueryRow(ctx, `
		SELECT COALESCE(stats.entity_count,0),COALESCE(stats.refreshed_at>=definition.updated_at,false)
		FROM catalog_library_dataset_definitions definition
		JOIN game_products product ON product.slug=$2
		LEFT JOIN catalog_library_dataset_stats stats
			ON stats.dataset_slug=definition.slug AND stats.product_id=product.id AND stats.locale=$3
		WHERE definition.slug=$1 AND definition.is_public`, dataset, product, locale).Scan(&total, &cached)
	if err != nil {
		return 0, false, fmt.Errorf("read cached dataset summary count: %w", err)
	}
	return total, cached, nil
}

// summaryTotalKey identifies the effective filters (after dataset
// resolution) that determine a Summaries total.
func summaryTotalKey(params SummaryParams, product, locale string, datasetTotal bool) string {
	optional := func(value *int) string {
		if value == nil {
			return "-"
		}
		return strconv.Itoa(*value)
	}
	return strings.Join([]string{"summary", product, locale, params.Expansion, strconv.FormatBool(datasetTotal),
		strings.TrimSpace(params.Type), strings.TrimSpace(params.Dataset), strings.TrimSpace(params.Query),
		strings.TrimSpace(params.Category), strings.Join(params.Facets, "\x01"),
		optional(params.ItemClassID), optional(params.MinItemLevel), optional(params.MaxItemLevel),
		optional(params.MinRequiredLevel), optional(params.MaxRequiredLevel),
		subclassKey(params.ItemSubclassIDs), subclassKey(params.ExcludedItemSubclassIDs)}, "\x00")
}

func subclassKey(ids []int32) string {
	if ids == nil {
		return "-"
	}
	parts := make([]string, len(ids))
	for index, id := range ids {
		parts[index] = strconv.Itoa(int(id))
	}
	return "[" + strings.Join(parts, ",") + "]"
}

func (s *Service) summaryCount(ctx context.Context, params SummaryParams, product, locale string) (int64, error) {
	query := strings.TrimSpace(params.Query)
	category := strings.TrimSpace(params.Category)
	entityType := strings.TrimSpace(params.Type)
	filterPaths, err := summaryFilterPaths(category, params.Facets)
	if err != nil {
		return 0, err
	}
	if params.Expansion == "" && query == "" && len(filterPaths) == 0 && params.MinItemLevel == nil && params.MaxItemLevel == nil && params.MinRequiredLevel == nil && params.MaxRequiredLevel == nil && params.ItemClassID == nil {
		var total int64
		err := s.postgres.QueryRow(ctx, `
			SELECT COALESCE(sum(stats.entity_count),0)
			FROM catalog_public_summary_stats stats
			JOIN game_products product ON product.id=stats.product_id
			WHERE product.slug=$1 AND stats.locale=$2 AND ($3='' OR stats.entity_type=$3)`,
			product, locale, entityType).Scan(&total)
		if err != nil {
			return 0, fmt.Errorf("read public entity summary count: %w", err)
		}
		return total, nil
	}
	if query == "" && category != "" && len(params.Facets) == 0 && params.MinItemLevel == nil && params.MaxItemLevel == nil && params.MinRequiredLevel == nil && params.MaxRequiredLevel == nil && params.ItemClassID == nil && !strings.HasPrefix(product, "wow") {
		var total int64
		err := s.postgres.QueryRow(ctx, `
			SELECT COALESCE(stats.entity_count,0) FROM catalog_categories category
			JOIN game_products product ON product.id=category.product_id
			LEFT JOIN catalog_category_stats stats ON stats.category_id=category.id
			WHERE product.slug=$1 AND category.entity_type=$2 AND category.path=$3`,
			product, entityType, category).Scan(&total)
		if errors.Is(err, pgx.ErrNoRows) {
			return 0, nil
		}
		if err != nil {
			return 0, fmt.Errorf("read cached category summary count: %w", err)
		}
		return total, nil
	}
	categories, inventory := itemslot.SplitFilters(entityType, filterPaths)
	var total int64
	err = s.inSearchTransaction(ctx, func(tx pgx.Tx) error {
		return tx.QueryRow(ctx, `
		WITH RECURSIVE `+searchCountCandidatesSQL("$3", params.fuzzyNamesSQL("$5", "$6"), narrowSearchSQL("$5", "$6", "$7", "$8", "$9", "$11", "$12"))+`
		), requested_paths(path) AS (
			SELECT unnest($4::text[])
		), selected_categories(root_path,id) AS (
			SELECT requested.path,category.id FROM requested_paths requested
			JOIN catalog_categories category ON category.path=requested.path
			JOIN game_products product ON product.id=category.product_id
			WHERE product.slug=$1 AND category.entity_type=$2
			UNION ALL SELECT selected.root_path,child.id FROM catalog_categories child
			JOIN selected_categories selected ON child.parent_id=selected.id
		)
		SELECT count(*) FROM game_entities entity
		JOIN game_products product ON product.id=entity.product_id
		JOIN game_entity_versions version ON version.id=entity.published_version_id
		LEFT JOIN game_entity_localizations localized ON localized.version_id=version.id AND localized.locale=$10
		LEFT JOIN game_entity_localizations fallback ON fallback.version_id=version.id AND fallback.locale='en_US'
		LEFT JOIN catalog_items item ON item.version_id=version.id
		LEFT JOIN search_candidates search ON search.version_id=version.id

		WHERE entity.deleted_at IS NULL AND product.slug=$1 AND ($2='' OR entity.entity_type=$2)
			`+publicCatalogDisplayNamePredicate("localized", "fallback")+`
			`+listedRecordPredicate("entity", "version", "localized", "fallback")+expansionPredicate(params.Expansion, "entity", "version", "$13")+" AND $13::text IS NOT NULL "+`
			AND NOT EXISTS (SELECT 1 FROM requested_paths requested WHERE NOT EXISTS (
 SELECT 1 FROM game_entity_categories assignment JOIN selected_categories selected ON selected.id=assignment.category_id
 WHERE assignment.version_id=version.id AND selected.root_path=requested.path))
			AND ($14::text[] IS NULL OR upper(btrim(item.inventory_type))=ANY($14))
			AND ($5::int IS NULL OR item.item_level >= $5)
			AND ($6::int IS NULL OR item.item_level <= $6)
			AND ($7::int IS NULL OR item.required_level >= $7)
			AND ($8::int IS NULL OR item.required_level <= $8)
			AND ($9::int IS NULL OR item.item_class_id=$9)
			AND ($11::int[] IS NULL OR item.item_subclass_id=ANY($11::int[]))
			AND (item.item_subclass_id IS NULL OR item.item_subclass_id<>ALL(COALESCE($12::int[],'{}')))
			AND ($3='' OR search.version_id IS NOT NULL)`, product, entityType, query, categories, params.MinItemLevel, params.MaxItemLevel,
			params.MinRequiredLevel, params.MaxRequiredLevel, params.ItemClassID, locale,
			params.ItemSubclassIDs, params.ExcludedItemSubclassIDs, params.Expansion, inventory).Scan(&total)
	})
	if err != nil {
		return 0, fmt.Errorf("count game entity summaries: %w", err)
	}
	return total, nil
}

func summaryFilterPaths(category string, facets []string) ([]string, error) {
	seen := make(map[string]struct{}, len(facets)+1)
	paths := make([]string, 0, len(facets)+1)
	for _, raw := range append([]string{category}, facets...) {
		path := strings.TrimSpace(raw)
		if path == "" {
			continue
		}
		if len(path) > 192 {
			return nil, invalidRequest("facet path must not exceed 192 characters")
		}
		if _, ok := seen[path]; ok {
			continue
		}
		seen[path] = struct{}{}
		paths = append(paths, path)
	}
	if len(paths) > 8 {
		return nil, invalidRequest("at most 8 facet paths are allowed")
	}
	return paths, nil
}

func encodeSummaryCursor(id uuid.UUID, rank int, ranked bool) string {
	if !ranked {
		return encodeCursor(id)
	}
	return base64.RawURLEncoding.EncodeToString([]byte("r2\x1f" + strconv.Itoa(rank) + "\x1f" + id.String()))
}

func decodeSummaryCursor(cursor string, ranked bool) (uuid.UUID, *int, error) {
	if cursor == "" {
		return uuid.Nil, nil, nil
	}
	if !ranked {
		id, err := decodeCursor(cursor)
		return id, nil, err
	}
	decoded, err := base64.RawURLEncoding.DecodeString(cursor)
	if err != nil {
		return uuid.Nil, nil, invalidRequest("cursor is invalid")
	}
	parts := strings.Split(string(decoded), "\x1f")
	if len(parts) != 3 || parts[0] != "r2" {
		return uuid.Nil, nil, invalidRequest("cursor is invalid for ranked search")
	}
	rank, err := strconv.Atoi(parts[1])
	if err != nil || rank < 0 {
		return uuid.Nil, nil, invalidRequest("cursor is invalid for ranked search")
	}
	id, err := uuid.Parse(parts[2])
	if err != nil {
		return uuid.Nil, nil, invalidRequest("cursor is invalid for ranked search")
	}
	return id, &rank, nil
}

func summaryHighlights(locale string, requiredLevel *int, inventoryType, school, castTime *string, cooldown *int) []Highlight {
	highlights := make([]Highlight, 0, 3)
	if requiredLevel != nil && *requiredLevel > 0 {
		key := "Requires level"
		if locale == "ru_RU" {
			key = "Требуется уровень"
		}
		highlights = append(highlights, Highlight{Key: "required_level", Value: key + " " + strconv.Itoa(*requiredLevel)})
	}
	if inventoryType != nil {
		if value := inventoryTypeSummary(strings.TrimSpace(*inventoryType), locale); value != "" {
			highlights = append(highlights, Highlight{Key: "inventory_type", Value: value})
		}
	}
	if school != nil && strings.TrimSpace(*school) != "" {
		highlights = append(highlights, Highlight{Key: "school", Value: strings.TrimSpace(*school)})
	}
	if castTime != nil && strings.TrimSpace(*castTime) != "" {
		highlights = append(highlights, Highlight{Key: "cast_time", Value: strings.TrimSpace(*castTime)})
	}
	if cooldown != nil && *cooldown > 0 {
		highlights = append(highlights, Highlight{Key: "cooldown_ms", Value: strconv.Itoa(*cooldown) + " ms"})
	}
	if len(highlights) > 3 {
		return highlights[:3]
	}
	return highlights
}

func inventoryTypeSummary(raw, locale string) string {
	code := itemslot.Code(raw)
	if code == 0 {
		return ""
	}
	en := map[int]string{
		1: "Head", 2: "Neck", 3: "Shoulder", 5: "Chest", 6: "Waist", 7: "Legs",
		8: "Feet", 9: "Wrist", 10: "Hands", 11: "Finger", 12: "Trinket", 13: "One-Hand",
		14: "Shield", 15: "Ranged", 16: "Back", 17: "Two-Hand", 21: "Main Hand",
		22: "Off Hand", 23: "Held In Off-hand", 26: "Ranged",
	}
	ru := map[int]string{
		1: "Голова", 2: "Шея", 3: "Плечи", 5: "Грудь", 6: "Пояс", 7: "Ноги",
		8: "Ступни", 9: "Запястья", 10: "Кисти рук", 11: "Палец", 12: "Аксессуар",
		13: "Одноручное", 14: "Щит", 15: "Дальний бой", 16: "Спина", 17: "Двуручное",
		21: "Правая рука", 22: "Левая рука", 23: "Левая рука", 26: "Дальний бой",
	}
	if locale == "ru_RU" {
		return ru[code]
	}
	return en[code]
}

// Catalog text search. Published names (catalog_delivery_order) answer in tens
// of milliseconds. game_entity_localizations keeps every version ever imported:
// a common word there is hundreds of thousands of rows (13 s for "fire", measured
// 2026-12-24), trigram similarity 8–25 s for short words at pg_trgm's 0.3 default.
// So descriptions, then similar names (at fuzzySearchThreshold), are read only
// when fewer than fuzzySearchFallbackBelow entities matched before them, and the
// whole search runs under a statement timeout.
const (
	fuzzySearchFallbackBelow = 20
	describedSearchLimit     = 500
	nameSearchLimit          = 4000
	fuzzySearchMinQueryRunes = 4
	fuzzySearchThreshold     = "0.5"
	searchStatementTimeout   = 8 * time.Second
)

// narrowSearchSQL puts the item filters of a query on catalog_delivery_order, so
// that the names found are only those the page or the total can include. The
// placeholders: item level from and to, required level from and to, item class,
// subclasses, excluded subclasses.
func narrowSearchSQL(minItem, maxItem, minRequired, maxRequired, class, subclasses, excluded string) string {
	return strings.NewReplacer("{minItem}", minItem, "{maxItem}", maxItem, "{minRequired}", minRequired, "{maxRequired}", maxRequired,
		"{class}", class, "{subclasses}", subclasses, "{excluded}", excluded).Replace(`
				AND ({minItem}::int IS NULL OR named.item_level >= {minItem}) AND ({maxItem}::int IS NULL OR named.item_level <= {maxItem})
				AND ({minRequired}::int IS NULL OR named.required_level >= {minRequired}) AND ({maxRequired}::int IS NULL OR named.required_level <= {maxRequired})
				AND ({class}::int IS NULL OR named.item_class_id={class})
				AND ({subclasses}::int[] IS NULL OR named.item_subclass_id=ANY({subclasses}::int[]))
				AND (named.item_subclass_id IS NULL OR named.item_subclass_id<>ALL(COALESCE({excluded}::int[],'{}')))`)
}

// Limit the expensive trigram recheck to the two published item names within
// the requested level interval. The COALESCE expression and both locales match
// catalog_delivery_item_level_idx. The usual publication, visibility and level
// checks still run after ranking. Both bounds are validated as non-negative,
// so the indexed sentinel for an unknown level (-1) cannot match.
func (p SummaryParams) fuzzyNamesSQL(minItem, maxItem string) string {
	if strings.TrimSpace(p.Type) == "item" && p.MinItemLevel != nil && p.MaxItemLevel != nil {
		return `SELECT version_id,locale,name FROM catalog_delivery_order
			WHERE product_id=(SELECT id FROM game_products WHERE slug=$1)
				AND locale IN ('en_US','ru_RU') AND entity_type='item'
				AND COALESCE(item_level,-1) BETWEEN ` + minItem + `::int AND ` + maxItem + `::int
				AND name % {q} OFFSET 0`
	}
	// OFFSET 0 keeps the trigram GIN scan on unbounded searches; pushing
	// the locale filter down can cause millions of similarity checks.
	return `SELECT version_id,locale,name FROM game_entity_localizations WHERE name % {q} OFFSET 0`
}

// searchPageCandidatesSQL ranks the candidates of one page. Only the best
// nameSearchLimit names are ranked in full, unless a facet or an expansion,
// which the names table cannot answer, still has to filter them.
func searchPageCandidatesSQL(q, fuzzyNames, narrow string, filteredLater bool) string {
	limit := strconv.Itoa(nameSearchLimit)
	if filteredLater {
		limit = "ALL"
	}
	return strongSearchSQL(q, fuzzyNames, narrow, limit) + rankedCandidatesSQL
}

// searchCountCandidatesSQL finds every match for a total; nothing is ranked.
func searchCountCandidatesSQL(q, fuzzyNames, narrow string) string {
	return strongSearchSQL(q, fuzzyNames, narrow, "ALL") + `search_candidates(version_id) AS MATERIALIZED (
			SELECT version_id FROM strong_search UNION SELECT version_id FROM fuzzy_search`
}

// strongSearchSQL defines strong_search and fuzzy_search over published
// versions for the search text bound to placeholder q (for example "$5").
func strongSearchSQL(q, fuzzyNames, narrow, nameLimit string) string {
	return strings.NewReplacer("{q}", q, "{narrow}", narrow, "{nameLimit}", nameLimit,
		"{fallbackBelow}", strconv.Itoa(fuzzySearchFallbackBelow),
		"{describedLimit}", strconv.Itoa(describedSearchLimit),
		"{minRunes}", strconv.Itoa(fuzzySearchMinQueryRunes)).Replace(`search_words AS MATERIALIZED (
			SELECT to_tsquery('simple',COALESCE(string_agg(quote_literal(word)||':*',' & '),'')) AS query
			FROM regexp_split_to_table(lower({q}),'[^[:alnum:]_]+') word WHERE word<>''
		), name_search(version_id,rank) AS MATERIALIZED (
			SELECT named.version_id,max(CASE
				WHEN named.name=lower({q}) THEN 9000
				WHEN starts_with(named.name,lower({q})) THEN 8000
				WHEN named.name_search @@ plainto_tsquery('simple',{q}) THEN 7500
				ELSE 7000 END) AS rank
			FROM catalog_delivery_order named
			WHERE {q}<>'' AND {q}!~'^[0-9]+$' AND named.name_search @@ (SELECT query FROM search_words)
				AND named.product_id=(SELECT id FROM game_products WHERE slug=$1) AND ($2='' OR named.entity_type=$2){narrow}
			GROUP BY named.version_id,named.entity_type
			ORDER BY rank DESC,named.entity_type IN ('item','mount','achievement','talent','pvp_talent','class','specialization') DESC,named.version_id
			LIMIT {nameLimit}
		), strong_search(version_id,rank) AS MATERIALIZED (
			SELECT version_id,rank FROM name_search
			UNION ALL
			(SELECT described.version_id,6500
			FROM game_entity_localizations described
			JOIN game_entities published ON published.published_version_id=described.version_id AND published.deleted_at IS NULL AND published.product_id=(SELECT id FROM game_products WHERE slug=$1) AND ($2='' OR published.entity_type=$2)
			WHERE (SELECT count(*) FROM name_search) < {fallbackBelow} AND {q}<>'' AND {q}!~'^[0-9]+$'
				AND described.search_document @@ websearch_to_tsquery('simple',{q})
			LIMIT {describedLimit})
			UNION ALL
			SELECT alias.version_id,greatest(
				CASE WHEN lower(alias.alias)=lower({q}) THEN 8500 ELSE 0 END,
				CASE WHEN alias.alias ILIKE {q}||'%' THEN 7500 ELSE 0 END,
				CASE WHEN alias.alias % {q} THEN 5500+(similarity(alias.alias,{q})*1000)::int ELSE 0 END
			)
			FROM catalog_entity_aliases alias
			WHERE {q}<>'' AND {q}!~'^[0-9]+$' AND (alias.alias ILIKE {q}||'%' OR alias.alias % {q})
			UNION ALL
			SELECT numeric_entity.published_version_id,10000 FROM game_entities numeric_entity
			WHERE {q}~'^[0-9]+$' AND numeric_entity.external_id={q}::bigint AND numeric_entity.deleted_at IS NULL
		), fuzzy_search(version_id,rank) AS MATERIALIZED (
			SELECT fuzzy.version_id,6000+(similarity(fuzzy.name,{q})*1000)::int
			FROM (` + fuzzyNames + `) fuzzy
			JOIN game_entities published ON published.published_version_id=fuzzy.version_id AND published.deleted_at IS NULL AND published.product_id=(SELECT id FROM game_products WHERE slug=$1) AND ($2='' OR published.entity_type=$2)
			WHERE (SELECT count(DISTINCT version_id) FROM strong_search) < {fallbackBelow}
				AND char_length({q}) >= {minRunes} AND {q}!~'^[0-9]+$' AND fuzzy.locale IN ('en_US','ru_RU')
		), `)
}

// rankedCandidatesSQL defines search_candidates(version_id,rank): the best match
// of each entity, then what a player looks for first.
const rankedCandidatesSQL = `search_candidates(version_id,rank) AS MATERIALIZED (
			SELECT candidate.version_id,(max(candidate.rank)*1000
 + CASE WHEN published.entity_type='spell' AND (EXISTS(SELECT 1 FROM catalog_spell_owners owner WHERE owner.spell_version_id=candidate.version_id AND owner.owner_type IN ('class','specialization')) OR EXISTS (
 SELECT 1 FROM game_entity_links ability
 JOIN game_entity_versions spell_version ON spell_version.id=candidate.version_id AND spell_version.build_id=ability.build_id
 JOIN game_entities talent ON talent.id=ability.source_entity_id AND talent.deleted_at IS NULL
 JOIN game_entity_versions talent_version ON talent_version.id=talent.published_version_id AND talent_version.build_id=ability.build_id
 JOIN game_entity_links ownership ON ownership.source_entity_id=talent.id AND ownership.build_id=ability.build_id AND ownership.relation_type='owned_by'
 JOIN game_entities owner ON owner.id=ownership.target_entity_id AND owner.product_id=published.product_id AND owner.entity_type IN ('class','specialization') AND owner.deleted_at IS NULL
 JOIN game_entity_versions owner_version ON owner_version.id=owner.published_version_id AND owner_version.build_id=ability.build_id
 WHERE ability.target_entity_id=published.id AND ability.relation_type IN ('grants','modifies','replaces'))) THEN 500
 WHEN published.entity_type IN ('item','mount','achievement') THEN 400
 WHEN published.entity_type IN ('talent','pvp_talent','class','specialization') THEN 450 ELSE 0 END
 + CASE WHEN EXISTS(SELECT 1 FROM game_entity_localizations detail WHERE detail.version_id=candidate.version_id AND detail.locale IN ('en_US','ru_RU') AND NULLIF(detail.description,'') IS NOT NULL) THEN 20 ELSE 0 END
 + CASE WHEN EXISTS(SELECT 1 FROM catalog_entity_icons icon JOIN game_entity_versions v ON v.build_id=icon.build_id
 WHERE v.id=candidate.version_id AND icon.entity_type=published.entity_type AND icon.external_id=published.external_id AND NULLIF(icon.icon_name,'') IS NOT NULL) THEN 10 ELSE 0 END)::int FROM (
				SELECT version_id,rank FROM strong_search UNION ALL SELECT version_id,rank FROM fuzzy_search
			) candidate JOIN game_entities published ON published.published_version_id=candidate.version_id AND published.deleted_at IS NULL AND published.product_id=(SELECT id FROM game_products WHERE slug=$1) AND ($2='' OR published.entity_type=$2) WHERE candidate.rank>0 GROUP BY candidate.version_id,published.id,published.product_id,published.entity_type,published.external_id`

// Only retail item text searches with both item-level bounds may scan
// enough cold pages to need extra time. Leave room inside the library's
// 15-second request for reading the selected items and their effects.
func (p SummaryParams) pageSearchTimeout() time.Duration {
	product, query := strings.TrimSpace(p.Product), strings.TrimSpace(p.Query)
	if (product == "" || product == "wow") && strings.TrimSpace(p.Type) == "item" &&
		p.MinItemLevel != nil && p.MaxItemLevel != nil && query != "" {
		if _, err := strconv.ParseUint(query, 10, 64); err != nil {
			return 12 * time.Second
		}
	}
	return searchStatementTimeout
}

// A broad site search can hit statement_timeout while reading cold ranking
// data. Retry the same page once in a fresh read-only transaction, without
// repeating the count or changing ranks/cursors. Keep at most one retry in
// flight per service and never queue others behind a slow database.
func (s *Service) runSearchPage(ctx context.Context, p SummaryParams, run func(context.Context, time.Duration) error) error {
	err := run(ctx, p.pageSearchTimeout())
	if err == nil || ctx.Err() != nil || strings.TrimSpace(p.Query) == "" || p.Type != "" ||
		p.Dataset != "" || p.Expansion != "" || p.Category != "" || len(p.Facets) != 0 ||
		p.MinItemLevel != nil || p.MaxItemLevel != nil || p.MinRequiredLevel != nil || p.MaxRequiredLevel != nil ||
		p.ItemClassID != nil || len(p.ItemSubclassIDs) != 0 || len(p.ExcludedItemSubclassIDs) != 0 {
		return err
	}
	var pgErr *pgconn.PgError
	if !errors.As(err, &pgErr) || pgErr.Code != "57014" || !strings.Contains(pgErr.Message, "statement timeout") {
		return err
	}
	const budget = 3 * time.Second
	if deadline, ok := ctx.Deadline(); ok && time.Until(deadline) < budget {
		return err
	}
	if !s.searchRetry.TryLock() {
		return err
	}
	defer s.searchRetry.Unlock()
	retry, cancel := context.WithTimeout(ctx, budget)
	defer cancel()
	return run(retry, budget)
}

// inSearchTransaction runs a catalog text search with the fuzzy threshold and a
// statement timeout scoped to this read-only transaction.
func (s *Service) inSearchTransaction(ctx context.Context, run func(pgx.Tx) error) error {
	return s.inSearchTransactionWithTimeout(ctx, searchStatementTimeout, run)
}

func (s *Service) inSearchTransactionWithTimeout(ctx context.Context, timeout time.Duration, run func(pgx.Tx) error) error {
	tx, err := s.postgres.BeginTx(ctx, pgx.TxOptions{AccessMode: pgx.ReadOnly})
	if err != nil {
		return fmt.Errorf("begin catalog search: %w", err)
	}
	defer tx.Rollback(ctx) //nolint:errcheck // after Commit the rollback is a no-op
	for _, setting := range []string{
		"SET LOCAL pg_trgm.similarity_threshold = " + fuzzySearchThreshold,
		// Optional filters and sorts require parameter-specific index plans.
		"SET LOCAL plan_cache_mode = force_custom_plan",
		fmt.Sprintf("SET LOCAL statement_timeout = %d", timeout.Milliseconds()),
	} {
		if _, err := tx.Exec(ctx, setting); err != nil {
			return fmt.Errorf("configure catalog search: %w", err)
		}
	}
	if err := run(tx); err != nil {
		return err
	}
	return tx.Commit(ctx)
}

// Batch ID lookups use the indexed publication path, without search ranking.
func validateExternalIDs(params SummaryParams) error {
	if len(params.ExternalIDs) > 100 || params.Limit != 100 || params.Query != "" || params.Category != "" || len(params.Facets) > 0 || params.Dataset != "" || params.Cursor != "" {
		return invalidRequest("externalIds requires at most 100 IDs, limit=100, and no search, category, dataset or cursor")
	}
	for _, id := range params.ExternalIDs {
		if id <= 0 || id > 10000000 {
			return invalidRequest("invalid externalIds")
		}
	}
	return nil
}
