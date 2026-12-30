package catalog

import (
	"context"
	"fmt"
	"maps"
	"math"
	"regexp"
	"slices"
	"strconv"
	"strings"
	"unicode"
)

var (
	spellDescriptionToken            = regexp.MustCompile(`\$@spelldesc(\d+)`)
	spellNameToken                   = regexp.MustCompile(`\$@spellname(\d+)`)
	spellIconToken                   = regexp.MustCompile(`\$@spellicon(\d+)`)
	spellConditionalToken            = regexp.MustCompile(`\$\?([A-Za-z][A-Za-z0-9_|-]*)`)
	spellConditionalSpellID          = regexp.MustCompile(`^[as]([0-9]+)$`)
	spellValueExpression             = regexp.MustCompile(`\$\{\$(\d*)([smM])(\d+)((?:[/*+-]-?(?:\d+(?:\.\d+)?|\.\d+))*)\}(?:\.1)?`)
	spellPercentDifferenceExpression = regexp.MustCompile(`\$\{\$(\d*)[sS](\d+)-\$(\d*)[sS](\d+)%\$(\d*)[sS](\d+)\}`)
	spellValueOperation              = regexp.MustCompile(`([/*+-])(-?(?:\d+(?:\.\d+)?|\.\d+))`)
	// Durations embedded in a `${...}` arithmetic expression must remain a
	// number until the expression is evaluated. Replacing `$d` with "20 sec"
	// first would turn a valid expression into invalid source text.
	spellExpressionCurrentDurationToken = regexp.MustCompile(`\$\{([^{}]*)\$d\b([^{}]*)\}`)
	// `$<rolemult>` is evaluated by the game client from the player's role.
	// A catalog page has no player context, so it must never invent a numeric
	// value.  Replace the complete dynamic expression with an explicit,
	// player-readable qualifier instead of leaking the client template.
	spellRoleMultiplierExpression = regexp.MustCompile(`\$\{[^{}]*\$<(?:healing)?rolemult>[^{}]*\}`)
	spellDurationToken            = regexp.MustCompile(`\$(\d+)d\b`)
	// Some item effects use `$d1` / `$123d1`. The suffix selects the
	// duration-bearing effect but does not change the spell duration exposed
	// by the DB2 snapshot, so it is resolved through the same source as `$d`.
	spellDurationWithIndexToken = regexp.MustCompile(`\$(\d*)d\d+\b`)
	spellMaxDurationToken       = regexp.MustCompile(`\$(\d+)D\b`)
	spellEffectToken            = regexp.MustCompile(`\$(\d+)s(\d+)\b`)
	spellRadiusToken            = regexp.MustCompile(`\$(\d*)[aA](\d*)\b`)
	spellMagnitudeToken         = regexp.MustCompile(`\$(\d*)m(\d+)\b`)
	// `$M<n>` is the capitalized Blizzard magnitude form. It addresses the
	// current spell only (unlike `$123m<n>`), and commonly appears in item
	// effects as a human-readable duration/count such as `$M2 min.`.
	spellMaxMagnitudeToken          = regexp.MustCompile(`\$M(\d+)\b`)
	spellExplicitMaxMagnitudeToken  = regexp.MustCompile(`\$(\d+)M(\d+)\b`)
	spellExplicitCapitalEffectToken = regexp.MustCompile(`\$(\d+)S(\d+)\b`)
	// Item-enchantment values are addressed from the owning spell's effect:
	// `$ec1s1` means enchantment on EffectIndex 0, EffectPointsMin_0.
	spellEnchantmentEffectToken = regexp.MustCompile(`\$ec(\d+)s(\d+)\b`)
	spellEnchantmentValueToken  = regexp.MustCompile(`\$ec(\d+)\b`)
	spellPrimaryStatToken       = regexp.MustCompile(`\$pri\b`)
	// Blizzard uses `$ecim` and `$ecix` for the selected enchantment's
	// minimum and maximum applicable item levels respectively.
	spellEnchantmentItemLevelToken = regexp.MustCompile(`\$eci([mx])\b`)
	spellHomeLocationToken         = regexp.MustCompile(`\$z\b`)
	spellCounterMaximumToken       = regexp.MustCompile(`\$ctrmax\d+\b`)
	// A final display safeguard for a supported Blizzard client macro whose
	// numeric source is absent from the build snapshot. The raw source remains
	// in RawDescription; the public resolved text must never expose `$...`.
	unresolvedTemplateExpression = regexp.MustCompile(`\$\{[^{}]*\}`)
	unresolvedTemplateToken      = regexp.MustCompile(`\$[A-Za-z0-9_@<>]+`)
	spellAuraValueToken          = regexp.MustCompile(`\$(\d*)w(\d+)\b`)
	spellPluralToken             = regexp.MustCompile(`\$l([^:;]*):([^:;]*):([^;]*);`)
	currentMaxStacksToken        = regexp.MustCompile(`\$u\b`)
	// Tick intervals may address the current spell (`$t2`) or a referenced
	// spell (`$1217960t2`). Keep the optional spell ID so item-effect blocks
	// can resolve their explicit reference instead of leaking a raw token.
	spellTickToken                = regexp.MustCompile(`\$(\d*)t(\d+)\b`)
	currentDurationToken          = regexp.MustCompile(`\$d\b`)
	currentDurationWithIndexToken = regexp.MustCompile(`\$d\d+\b`)
	currentMaxDurationToken       = regexp.MustCompile(`\$D\b`)
	currentEffectToken            = regexp.MustCompile(`\$s(\d+)\b`)
	// `$o<n>` is Blizzard's periodic-output form. It addresses the same
	// effect slot as `$s<n>` but is used in channel/heal-over-time text.
	currentOvertimeEffectToken = regexp.MustCompile(`\$o(\d+)\b`)
	// The capitalized form is used by profession and some item-effect tooltips;
	// it addresses the same current-spell effect as `$s<n>`.
	currentCapitalEffectToken = regexp.MustCompile(`\$S(\d+)\b`)
	// A chained `$?(a...)[A]?(a...)[B][C]` is Blizzard's compact stat-choice
	// conditional. It needs its own parser because it is not the ordinary
	// two-branch `$?condition[A][B]` form.
	spellAlternativeConditionalToken = regexp.MustCompile(`\$\?\(([^)]*)\)\[([^\]]*)\]\?\(([^)]*)\)\[([^\]]*)\]\[([^\]]*)\]`)
)

type spellDescriptionValues struct {
	Name          string
	Description   string
	DurationMS    int64
	MaxDurationMS int64
	// PowerCostMaxPct (SpellPower) backs `$m2` in health-cost templates and
	// MaxStacks (SpellAuraOptions.CumulativeAura) backs `$u`.
	PowerCostMaxPct float64
	MaxStacks       int64
	Effects         map[int]spellEffectValue
	Enchantments    map[int]spellEnchantmentValue
}

type spellEffectValue struct {
	BasePoints             float64
	Coefficient            float64
	AttackPowerCoefficient float64
	AmplitudeMS            int64
	Radius                 float64
}

type spellEnchantmentValue struct {
	Effects      map[int]float64
	ItemLevelMin float64
	ItemLevelMax float64
}

func resolveEntityDescriptions(ctx context.Context, cache *spellValueCache, entity *Entity) error {
	if !entityNeedsDescriptionValues(entity) {
		return nil
	}
	if entity.RawDescription == "" {
		entity.RawDescription = entity.Description
	}
	currentSpellID := descriptionSpellID(*entity)
	// Resolve every stored locale independently. A requested Russian detail
	// page must not leave the English localization marked as display-ready (or
	// vice versa), and each locale can reference a different spell text.
	valuesByLocale := make(map[string]map[int64]spellDescriptionValues, 2)
	for _, locale := range []string{"en_US", "ru_RU"} {
		values, err := cache.loadReferenced(ctx, spellValueKey{entity.Product, locale, *entity.BuildID}, currentSpellID, descriptionTexts(entity, locale))
		if err != nil {
			return err
		}
		valuesByLocale[locale] = values
		if localized, ok := entity.Localizations[locale]; ok {
			localized.ResolvedDescription = resolveDescriptionText(localized.Description, currentSpellID, values, descriptionLocale(localized.Description, locale))
			entity.Localizations[locale] = localized
		}
	}

	values := valuesByLocale[entity.Locale]
	entity.Description = resolveDescriptionText(entity.Description, currentSpellID, values, descriptionLocale(entity.Description, entity.Locale))
	entity.ResolvedDescription = entity.Description
	if entity.Tooltip == nil {
		return nil
	}
	// The list and detail clients render Tooltip.PlainText directly. Keep it
	// in sync with the resolved description instead of exposing raw source
	// variables in the main tooltip paragraph. Effect blocks below are handled
	// separately because each block can refer to a different spell.
	// Resolve block-owned templates before the remaining prose: sanitizing the
	// whole paragraph first destroys the template needed for replacement.
	for _, block := range entity.Tooltip.Blocks {
		raw, ok := block["text"].(string)
		if !ok || raw == "" {
			continue
		}

		if block["effect_kind"] == "socket_bonus" {
			resolved := resolveStaticGemText(raw, block)
			if strings.Contains(resolved, "$k") {
				// The client budget is absent: retain raw_text/stats for data
				// consumers, but do not turn an unknown rating into display X.
				block["text"] = ""
				entity.Tooltip.PlainText = strings.ReplaceAll(entity.Tooltip.PlainText, raw, "")
				continue
			}
			entity.Tooltip.PlainText = strings.ReplaceAll(entity.Tooltip.PlainText, raw, resolved)
			raw = resolved
			block["text"] = resolved
		}
		blockSpellID := int64Value(block["spell_id"])
		blockValues := values
		if blockSpellID > 0 {
			// A block may use current-spell tokens (`$s1`, `$d`) without an
			// explicit ID in the text. Load the referenced spell as the current
			// context while retaining all values already discovered for nested
			// `$123s1`/`$@spelldesc123` expressions.
			loaded := map[int64]spellDescriptionValues(nil)
			var err error
			if _, alreadyLoaded := values[blockSpellID]; !alreadyLoaded {
				loaded, err = cache.loadReferenced(ctx, spellValueKey{entity.Product, entity.Locale, *entity.BuildID}, blockSpellID, []string{raw})
			}
			if err != nil {
				return err
			}
			if len(loaded) > 0 {
				blockValues = make(map[int64]spellDescriptionValues, len(values)+len(loaded))
				maps.Copy(blockValues, values)
				maps.Copy(blockValues, loaded)
			}
		}
		resolved := resolveDescriptionText(raw, blockSpellIDOrDefault(blockSpellID, currentSpellID), blockValues, descriptionLocale(raw, entity.Locale))
		if resolved == raw {
			continue
		}
		block["text"] = resolved
		block["resolution_source"] = "db2"
		entity.Tooltip.PlainText = strings.ReplaceAll(entity.Tooltip.PlainText, raw, resolved)
	}
	entity.Tooltip.PlainText = resolveDescriptionText(entity.Tooltip.PlainText, currentSpellID, values, descriptionLocale(entity.Tooltip.PlainText, entity.Locale))
	return nil
}

// descriptionTexts returns the template texts resolved for one locale: the
// stored localized description and, for the requested locale, the tooltip
// block texts.
func descriptionTexts(entity *Entity, locale string) []string {
	raw := ""
	if localized, ok := entity.Localizations[locale]; ok {
		raw = localized.Description
	}
	if raw == "" && locale == entity.Locale {
		raw = entity.Description
	}
	texts := []string{raw}
	if locale == entity.Locale && entity.Tooltip != nil {
		for _, block := range entity.Tooltip.Blocks {
			if text, ok := block["text"].(string); ok {
				texts = append(texts, text)
			}
		}
	}
	return texts
}

// entityNeedsDescriptionValues reports whether the entity has build-pinned
// description templates that resolveEntityDescriptions would substitute.
func entityNeedsDescriptionValues(entity *Entity) bool {
	if entity == nil || entity.BuildID == nil {
		return false
	}
	// Items can carry effect blocks whose text belongs to a referenced spell
	// (for example an on-use enchantment). Resolve those blocks too; without
	// this branch the public item tooltip keeps raw `$s1`/`$d` tokens even when
	// the spell's build-pinned values are available.
	if entity.Type != "spell" && entity.Type != "talent" && entity.Type != "pvp_talent" && entity.Tooltip == nil {
		return false
	}
	return entityHasDescriptionTemplates(entity)
}

var descriptionTemplateToken = regexp.MustCompile(`\$(?:@spell(?:desc|name)|[?A-Za-z{]|[0-9]+[A-Za-z])`)

func entityHasDescriptionTemplates(entity *Entity) bool {
	if entity == nil {
		return false
	}
	if descriptionTemplateToken.MatchString(entity.Description) {
		return true
	}
	for _, localized := range entity.Localizations {
		if descriptionTemplateToken.MatchString(localized.Description) {
			return true
		}
	}
	if entity.Tooltip != nil {
		for _, block := range entity.Tooltip.Blocks {
			if text, ok := block["text"].(string); ok && descriptionTemplateToken.MatchString(text) {
				return true
			}
		}
	}
	return false
}

func blockSpellIDOrDefault(blockSpellID, fallback int64) int64 {
	if blockSpellID > 0 {
		return blockSpellID
	}
	return fallback
}

func (s *Service) loadSpellDescriptionValues(ctx context.Context, product, locale string, buildID int64, ids []int64) (map[int64]spellDescriptionValues, error) {
	rows, err := s.postgres.Query(ctx, `
		SELECT entity.external_id,
			COALESCE(NULLIF(localized.name,''),NULLIF(fallback.name,''),''),
			COALESCE(NULLIF(localized.description,''),NULLIF(fallback.description,''),''),
			COALESCE((
				SELECT (power.payload->>'PowerCostMaxPct')::double precision
				FROM catalog_db2_rows power
				WHERE power.build_id=version.build_id AND power.table_name='SpellPower' AND power.locale='en_US'
				  AND power.payload ? 'SpellID'
				  AND (NULLIF(power.payload->>'SpellID',''))::bigint=entity.external_id
				  AND power.payload->>'PowerCostMaxPct' ~ '^-?[0-9]+(?:[.][0-9]+)?$'
				ORDER BY power.row_id
				LIMIT 1
			),0),
			COALESCE((
				SELECT (aura.payload->>'CumulativeAura')::bigint
				FROM catalog_db2_rows aura
				WHERE aura.build_id=version.build_id AND aura.table_name='SpellAuraOptions' AND aura.locale='en_US'
				  AND aura.payload ? 'SpellID'
				  AND (NULLIF(aura.payload->>'SpellID',''))::bigint=entity.external_id
				  AND aura.payload->>'CumulativeAura' ~ '^[0-9]+$'
				ORDER BY aura.row_id
				LIMIT 1
			),0),
			COALESCE((
				SELECT (block->>'milliseconds')::bigint
				FROM catalog_entity_tooltips tooltip
				CROSS JOIN LATERAL jsonb_array_elements(tooltip.blocks) block
				WHERE tooltip.version_id=version.id AND tooltip.locale='en_US'
				  AND block->>'type'='duration'
				LIMIT 1
			),CASE WHEN duration.payload->>'Duration' ~ '^-?[0-9]+$'
				THEN (duration.payload->>'Duration')::bigint END,0),
			COALESCE(CASE WHEN duration.payload->>'MaxDuration' ~ '^-?[0-9]+$'
				THEN (duration.payload->>'MaxDuration')::bigint END,
				CASE WHEN duration.payload->>'Duration' ~ '^-?[0-9]+$'
					THEN (duration.payload->>'Duration')::bigint END,0),
			effect.effect_index,effect.base_points::double precision,
			effect.coefficient::double precision,effect.attack_power_coefficient::double precision,
			COALESCE(effect.amplitude_ms,0),
			COALESCE(CASE WHEN radius.payload->>'RadiusMax' ~ '^-?[0-9]+(?:[.][0-9]+)?$'
				AND (radius.payload->>'RadiusMax')::double precision > 0
				THEN (radius.payload->>'RadiusMax')::double precision END,
				CASE WHEN radius.payload->>'Radius' ~ '^-?[0-9]+(?:[.][0-9]+)?$'
				THEN (radius.payload->>'Radius')::double precision END,0)
			,COALESCE(CASE WHEN COALESCE(NULLIF(enchantment.payload->>'ScalingClass','')::int,0)=0
                AND COALESCE(NULLIF(enchantment.payload->>'EffectScalingPoints_0','')::numeric,0)=0
                AND enchantment.payload->>'EffectPointsMin_0' ~ '^-?[0-9]+(?:[.][0-9]+)?$'
                THEN (enchantment.payload->>'EffectPointsMin_0')::double precision END,0)
			,COALESCE(CASE WHEN COALESCE(NULLIF(enchantment.payload->>'ScalingClass','')::int,0)=0
                AND COALESCE(NULLIF(enchantment.payload->>'EffectScalingPoints_1','')::numeric,0)=0
                AND enchantment.payload->>'EffectPointsMin_1' ~ '^-?[0-9]+(?:[.][0-9]+)?$'
                THEN (enchantment.payload->>'EffectPointsMin_1')::double precision END,0)
			,COALESCE(CASE WHEN COALESCE(NULLIF(enchantment.payload->>'ScalingClass','')::int,0)=0
                AND COALESCE(NULLIF(enchantment.payload->>'EffectScalingPoints_2','')::numeric,0)=0
                AND enchantment.payload->>'EffectPointsMin_2' ~ '^-?[0-9]+(?:[.][0-9]+)?$'
                THEN (enchantment.payload->>'EffectPointsMin_2')::double precision END,0)
			,COALESCE(CASE WHEN enchantment.payload->>'ItemLevelMin' ~ '^-?[0-9]+(?:[.][0-9]+)?$'
				THEN (enchantment.payload->>'ItemLevelMin')::double precision END,0)
			,COALESCE(CASE WHEN enchantment.payload->>'ItemLevelMax' ~ '^-?[0-9]+(?:[.][0-9]+)?$'
				THEN (enchantment.payload->>'ItemLevelMax')::double precision END,0)
		FROM game_products product
		JOIN game_entities entity ON entity.product_id=product.id AND entity.entity_type='spell'
			AND entity.external_id=ANY($2::bigint[]) AND entity.deleted_at IS NULL
		JOIN LATERAL (
            SELECT candidate.* FROM game_entity_versions candidate
            WHERE candidate.entity_id=entity.id AND candidate.build_id=$4
            ORDER BY candidate.revision DESC LIMIT 1
        ) version ON true
		LEFT JOIN game_entity_localizations localized ON localized.version_id=version.id AND localized.locale=$3
		LEFT JOIN game_entity_localizations fallback ON fallback.version_id=version.id AND fallback.locale='en_US'
		LEFT JOIN LATERAL (
			SELECT CASE WHEN misc.payload->>'DurationIndex' ~ '^[0-9]+$'
				THEN (misc.payload->>'DurationIndex')::bigint END AS duration_index
			FROM catalog_db2_rows misc
			WHERE misc.build_id=version.build_id AND misc.table_name='SpellMisc' AND misc.locale='en_US'
			  AND misc.payload ? 'SpellID'
			  AND (NULLIF(misc.payload->>'SpellID',''))::bigint=entity.external_id
			ORDER BY (COALESCE(NULLIF(misc.payload->>'DifficultyID','')::int,0)=0) DESC,misc.row_id
			LIMIT 1
		) misc ON true
		LEFT JOIN catalog_db2_rows duration ON duration.build_id=version.build_id
			AND duration.table_name='SpellDuration' AND duration.locale='en_US'
			AND duration.row_id=misc.duration_index
		LEFT JOIN LATERAL (`+descriptionEffectRows+`) effect ON true
		LEFT JOIN LATERAL (
			SELECT COALESCE(
				NULLIF(CASE WHEN effect.attributes->>'radius_index_1' ~ '^[0-9]+$'
					THEN (effect.attributes->>'radius_index_1')::bigint END,0),
				NULLIF(CASE WHEN effect.attributes->>'radius_index_0' ~ '^[0-9]+$'
					THEN (effect.attributes->>'radius_index_0')::bigint END,0),
				(SELECT COALESCE(
					CASE WHEN raw.payload->>'EffectRadiusIndex_1' ~ '^[0-9]+$'
						THEN (raw.payload->>'EffectRadiusIndex_1')::bigint END,
					CASE WHEN raw.payload->>'EffectRadiusIndex_0' ~ '^[0-9]+$'
						THEN (raw.payload->>'EffectRadiusIndex_0')::bigint END)
				 FROM catalog_db2_rows raw
				 WHERE raw.build_id=version.build_id AND raw.table_name='SpellEffect' AND raw.locale='en_US'
				   AND raw.payload ? 'SpellID'
				   AND (NULLIF(raw.payload->>'SpellID',''))::bigint=entity.external_id
				   AND raw.payload->>'EffectIndex'=effect.effect_index::text
				 ORDER BY (COALESCE(NULLIF(raw.payload->>'DifficultyID','')::int,0)=0) DESC,raw.row_id
				 LIMIT 1)
			) AS radius_index
		) radius_ref ON true
		LEFT JOIN catalog_db2_rows radius ON radius.build_id=version.build_id
			AND radius.table_name='SpellRadius' AND radius.locale='en_US'
			AND radius.row_id=radius_ref.radius_index
		LEFT JOIN catalog_db2_rows enchantment ON enchantment.build_id=version.build_id
			AND enchantment.table_name='SpellItemEnchantment' AND enchantment.locale='en_US'
			AND enchantment.row_id=CASE WHEN effect.attributes->>'misc_value_0' ~ '^[0-9]+$'
				THEN (effect.attributes->>'misc_value_0')::bigint END
		WHERE product.slug=$1
		ORDER BY entity.external_id,effect.effect_index`, product, ids, normalizeLocale(locale), buildID)
	if err != nil {
		return nil, fmt.Errorf("load spell description values: %w", err)
	}
	defer rows.Close()
	result := make(map[int64]spellDescriptionValues, len(ids))
	for rows.Next() {
		var id, duration, maxDuration, maxStacks int64
		var name, description string
		var powerCostMaxPct float64
		var effectIndex *int16
		var basePoints, coefficient, attackPowerCoefficient *float64
		var amplitude int64
		var radius *float64
		var enchantmentPoint0, enchantmentPoint1, enchantmentPoint2, enchantmentItemLevelMin, enchantmentItemLevelMax float64
		if err := rows.Scan(&id, &name, &description, &powerCostMaxPct, &maxStacks, &duration, &maxDuration, &effectIndex, &basePoints, &coefficient, &attackPowerCoefficient, &amplitude, &radius, &enchantmentPoint0, &enchantmentPoint1, &enchantmentPoint2, &enchantmentItemLevelMin, &enchantmentItemLevelMax); err != nil {
			return nil, fmt.Errorf("scan spell description values: %w", err)
		}
		value := result[id]
		value.Name, value.Description, value.DurationMS, value.MaxDurationMS = name, description, duration, maxDuration
		value.PowerCostMaxPct, value.MaxStacks = powerCostMaxPct, maxStacks
		if value.Effects == nil {
			value.Effects = make(map[int]spellEffectValue)
		}
		if effectIndex != nil {
			index := int(*effectIndex) + 1
			value.Effects[index] = spellEffectValue{
				BasePoints:             pointerFloat(basePoints),
				Coefficient:            pointerFloat(coefficient),
				AttackPowerCoefficient: pointerFloat(attackPowerCoefficient),
				AmplitudeMS:            amplitude,
				Radius:                 pointerFloat(radius),
			}
			if enchantmentPoint0 != 0 || enchantmentPoint1 != 0 || enchantmentPoint2 != 0 || enchantmentItemLevelMin != 0 || enchantmentItemLevelMax != 0 {
				if value.Enchantments == nil {
					value.Enchantments = make(map[int]spellEnchantmentValue)
				}
				value.Enchantments[index] = spellEnchantmentValue{
					Effects:      map[int]float64{1: enchantmentPoint0, 2: enchantmentPoint1, 3: enchantmentPoint2},
					ItemLevelMin: enchantmentItemLevelMin,
					ItemLevelMax: enchantmentItemLevelMax,
				}
			}
		}
		result[id] = value
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("iterate spell description values: %w", err)
	}
	return result, nil
}

func descriptionSpellID(entity Entity) int64 {
	if entity.Type == "spell" {
		return entity.ExternalID
	}
	if entity.Tooltip != nil {
		for _, block := range entity.Tooltip.Blocks {
			if block["type"] != "talent_spells" {
				continue
			}
			entries, _ := block["entries"].([]any)
			for _, raw := range entries {
				entry, _ := raw.(map[string]any)
				if id := int64Value(entry["external_id"]); id > 0 {
					return id
				}
			}
		}
	}
	if entity.Type == "talent" || entity.Type == "enchantment" {
		return int64Value(nestedValue(entity.Payload, "raidbots", "spellId"))
	}
	return int64Value(nestedValue(entity.Payload, "db2", "SpellID"))
}

func referencedSpellIDs(texts []string, currentSpellID int64) []int64 {
	unique := make(map[int64]struct{})
	if currentSpellID > 0 {
		unique[currentSpellID] = struct{}{}
	}
	for _, text := range texts {
		for _, expression := range []*regexp.Regexp{spellDescriptionToken, spellNameToken, spellIconToken, spellDurationToken, spellDurationWithIndexToken, spellMaxDurationToken, spellEffectToken, spellValueExpression, spellMagnitudeToken, spellExplicitMaxMagnitudeToken, spellAuraValueToken, spellRadiusToken, spellTickToken} {
			for _, match := range expression.FindAllStringSubmatch(text, -1) {
				if len(match) < 2 || match[1] == "" {
					continue
				}
				if id, err := strconv.ParseInt(match[1], 10, 64); err == nil && id > 0 {
					unique[id] = struct{}{}
				}
			}
		}
		for _, match := range spellConditionalToken.FindAllStringSubmatch(text, -1) {
			if len(match) != 2 {
				continue
			}
			if id, ok := conditionalSpellID(match[1]); ok {
				unique[id] = struct{}{}
			}
		}
	}
	ids := make([]int64, 0, len(unique))
	for id := range unique {
		ids = append(ids, id)
	}
	slices.Sort(ids)
	return ids
}

func resolveDescriptionText(text string, currentSpellID int64, values map[int64]spellDescriptionValues, locale string) string {
	return resolveDescriptionTextAtDepth(text, currentSpellID, values, locale, 0)
}

func resolveDescriptionTextAtDepth(text string, currentSpellID int64, values map[int64]spellDescriptionValues, locale string, depth int) string {
	if text == "" {
		return text
	}
	text = resolveAlternativeConditionalDescriptionTokens(text, locale)
	text = resolveConditionalDescriptionTokens(text, currentSpellID, values, locale)
	for range 4 {
		resolved := spellDescriptionToken.ReplaceAllStringFunc(text, func(token string) string {
			match := spellDescriptionToken.FindStringSubmatch(token)
			id, _ := strconv.ParseInt(match[1], 10, 64)
			if value := values[id]; value.Description != "" && value.Description != token {
				if depth < 3 {
					return resolveDescriptionTextAtDepth(value.Description, id, values, locale, depth+1)
				}
				return value.Description
			}
			return token
		})
		if resolved == text {
			break
		}
		text = resolved
	}
	// These macros are references to records already loaded from the
	// build-pinned DB2 snapshot. Names are usable text, while an inline icon
	// has no text equivalent and is deliberately omitted rather than exposing
	// an implementation token to the public catalog.
	text = spellNameToken.ReplaceAllStringFunc(text, func(token string) string {
		match := spellNameToken.FindStringSubmatch(token)
		id, _ := strconv.ParseInt(match[1], 10, 64)
		if name := values[id].Name; name != "" {
			return name
		}
		return token
	})
	text = spellIconToken.ReplaceAllStringFunc(text, func(token string) string {
		return ""
	})
	text = spellRoleMultiplierExpression.ReplaceAllStringFunc(text, func(token string) string {
		if locale == "ru_RU" {
			return "величину, зависящую от роли"
		}
		return "a role-adjusted value of"
	})
	text = spellHomeLocationToken.ReplaceAllStringFunc(text, func(token string) string {
		if locale == "ru_RU" {
			return "ваше место отдыха"
		}
		return "your home location"
	})
	text = spellCounterMaximumToken.ReplaceAllStringFunc(text, func(token string) string {
		if locale == "ru_RU" {
			return "максимальный уровень"
		}
		return "the maximum level"
	})
	if duration := values[currentSpellID].DurationMS; duration > 0 {
		seconds := formatDescriptionNumber(float64(duration) / 1000)
		text = spellExpressionCurrentDurationToken.ReplaceAllStringFunc(text, func(token string) string {
			match := spellExpressionCurrentDurationToken.FindStringSubmatch(token)
			return "${" + match[1] + seconds + match[2] + "}"
		})
	}
	text = spellValueExpression.ReplaceAllStringFunc(text, func(token string) string {
		match := spellValueExpression.FindStringSubmatch(token)
		id := currentSpellID
		if match[1] != "" {
			id, _ = strconv.ParseInt(match[1], 10, 64)
		}
		index, _ := strconv.Atoi(match[3])
		value, ok := spellEffectAt(values[id], index)
		if !ok {
			return token
		}
		if formatted, resolved := formatSpellEffectOperations(value, match[4]); resolved {
			return formatted
		}
		return token
	})
	text = spellPercentDifferenceExpression.ReplaceAllStringFunc(text, func(token string) string {
		match := spellPercentDifferenceExpression.FindStringSubmatch(token)
		spellID := func(raw string) int64 {
			if raw == "" {
				return currentSpellID
			}
			id, _ := strconv.ParseInt(raw, 10, 64)
			return id
		}
		valueAt := func(id int64, indexRaw string) (float64, bool) {
			index, _ := strconv.Atoi(indexRaw)
			effect, ok := spellEffectAt(values[id], index)
			return effect.BasePoints, ok && math.Abs(effect.BasePoints) > 0.000001
		}
		base, baseOK := valueAt(spellID(match[1]), match[2])
		reductionBase, reductionOK := valueAt(spellID(match[3]), match[4])
		percent, percentOK := valueAt(spellID(match[5]), match[6])
		if !baseOK || !reductionOK || !percentOK || math.Abs(base-reductionBase) > 0.000001 {
			return token
		}
		return formatDescriptionNumber(base * (1 - percent/100))
	})
	text = spellDurationToken.ReplaceAllStringFunc(text, func(token string) string {
		match := spellDurationToken.FindStringSubmatch(token)
		id, _ := strconv.ParseInt(match[1], 10, 64)
		if duration := values[id].DurationMS; duration != 0 {
			return formatDescriptionDuration(duration, locale)
		}
		return token
	})
	text = spellDurationWithIndexToken.ReplaceAllStringFunc(text, func(token string) string {
		match := spellDurationWithIndexToken.FindStringSubmatch(token)
		id := currentSpellID
		if match[1] != "" {
			id, _ = strconv.ParseInt(match[1], 10, 64)
		}
		if duration := values[id].DurationMS; duration != 0 {
			return formatDescriptionDuration(duration, locale)
		}
		return token
	})
	text = spellMaxDurationToken.ReplaceAllStringFunc(text, func(token string) string {
		match := spellMaxDurationToken.FindStringSubmatch(token)
		id, _ := strconv.ParseInt(match[1], 10, 64)
		if duration := values[id].MaxDurationMS; duration != 0 {
			return formatDescriptionDuration(duration, locale)
		}
		return token
	})
	text = spellEffectToken.ReplaceAllStringFunc(text, func(token string) string {
		match := spellEffectToken.FindStringSubmatch(token)
		id, _ := strconv.ParseInt(match[1], 10, 64)
		index, _ := strconv.Atoi(match[2])
		if value, ok := spellEffectAt(values[id], index); ok {
			if formatted, resolved := formatSpellEffect(value, "", 0); resolved {
				return formatted
			}
		}
		return token
	})
	// `$m<n>` (magnitude) and `$w<n>` (aura value) read the effect base points
	// as an absolute number; index 2 of `$m` prefers the SpellPower health cost
	// used by templates such as "spend $m2% health".
	text = spellMagnitudeToken.ReplaceAllStringFunc(text, func(token string) string {
		match := spellMagnitudeToken.FindStringSubmatch(token)
		id := currentSpellID
		if match[1] != "" {
			id, _ = strconv.ParseInt(match[1], 10, 64)
		}
		index, _ := strconv.Atoi(match[2])
		value, ok := values[id]
		if !ok {
			return token
		}
		if index == 2 && value.PowerCostMaxPct != 0 {
			return formatDescriptionNumber(math.Abs(value.PowerCostMaxPct))
		}
		if effect, exists := value.Effects[index]; exists && math.Abs(effect.BasePoints) > 0.000001 {
			return formatDescriptionNumber(math.Abs(effect.BasePoints))
		}
		return token
	})
	text = spellMaxMagnitudeToken.ReplaceAllStringFunc(text, func(token string) string {
		match := spellMaxMagnitudeToken.FindStringSubmatch(token)
		index, _ := strconv.Atoi(match[1])
		if effect, exists := values[currentSpellID].Effects[index]; exists && math.Abs(effect.BasePoints) > 0.000001 {
			return formatDescriptionNumber(math.Abs(effect.BasePoints))
		}
		return token
	})
	text = spellExplicitMaxMagnitudeToken.ReplaceAllStringFunc(text, func(token string) string {
		match := spellExplicitMaxMagnitudeToken.FindStringSubmatch(token)
		id, _ := strconv.ParseInt(match[1], 10, 64)
		index, _ := strconv.Atoi(match[2])
		if effect, exists := values[id].Effects[index]; exists && math.Abs(effect.BasePoints) > 0.000001 {
			return formatDescriptionNumber(math.Abs(effect.BasePoints))
		}
		return token
	})
	text = spellExplicitCapitalEffectToken.ReplaceAllStringFunc(text, func(token string) string {
		match := spellExplicitCapitalEffectToken.FindStringSubmatch(token)
		id, _ := strconv.ParseInt(match[1], 10, 64)
		index, _ := strconv.Atoi(match[2])
		if value, ok := spellEffectAt(values[id], index); ok {
			if formatted, resolved := formatSpellEffect(value, "", 0); resolved {
				return formatted
			}
		}
		return token
	})
	text = spellEnchantmentEffectToken.ReplaceAllStringFunc(text, func(token string) string {
		match := spellEnchantmentEffectToken.FindStringSubmatch(token)
		enchantmentIndex, _ := strconv.Atoi(match[1])
		effectIndex, _ := strconv.Atoi(match[2])
		if value, ok := values[currentSpellID].Enchantments[enchantmentIndex].Effects[effectIndex]; ok && math.Abs(value) > 0.000001 {
			return formatDescriptionNumber(math.Abs(value))
		}
		return token
	})
	text = spellEnchantmentValueToken.ReplaceAllStringFunc(text, func(token string) string {
		match := spellEnchantmentValueToken.FindStringSubmatch(token)
		enchantmentIndex, _ := strconv.Atoi(match[1])
		if value, ok := values[currentSpellID].Enchantments[enchantmentIndex].Effects[1]; ok && math.Abs(value) > 0.000001 {
			return formatDescriptionNumber(math.Abs(value))
		}
		// A one-effect spell can point to a multi-effect SpellItemEnchantment.
		// In that form `$ec2` addresses EffectPointsMin_1 of the same
		// enchantment, rather than a second spell effect.
		if value, ok := values[currentSpellID].Enchantments[1].Effects[enchantmentIndex]; ok && math.Abs(value) > 0.000001 {
			return formatDescriptionNumber(math.Abs(value))
		}
		return token
	})
	text = spellPrimaryStatToken.ReplaceAllStringFunc(text, func(token string) string {
		if locale == "ru_RU" {
			return "основную характеристику"
		}
		return "your primary stat"
	})
	text = spellEnchantmentItemLevelToken.ReplaceAllStringFunc(text, func(token string) string {
		match := spellEnchantmentItemLevelToken.FindStringSubmatch(token)
		enchantment := values[currentSpellID].Enchantments[1]
		level := enchantment.ItemLevelMin
		if match[1] == "m" && level <= 0 {
			// Several Midnight enchantments store their actual lower applicability
			// threshold in ItemLevelMax while ItemLevelMin is zero. Prefer the
			// non-zero source value over leaking `$ecim` to players.
			level = enchantment.ItemLevelMax
		}
		if match[1] == "x" {
			level = enchantment.ItemLevelMax
		}
		if level > 0 {
			return formatDescriptionNumber(level)
		}
		return token
	})
	text = spellAuraValueToken.ReplaceAllStringFunc(text, func(token string) string {
		match := spellAuraValueToken.FindStringSubmatch(token)
		id := currentSpellID
		if match[1] != "" {
			id, _ = strconv.ParseInt(match[1], 10, 64)
		}
		index, _ := strconv.Atoi(match[2])
		if effect, ok := values[id].Effects[index]; ok && math.Abs(effect.BasePoints) > 0.000001 {
			return formatDescriptionNumber(math.Abs(effect.BasePoints))
		}
		return token
	})
	text = spellRadiusToken.ReplaceAllStringFunc(text, func(token string) string {
		match := spellRadiusToken.FindStringSubmatch(token)
		id := currentSpellID
		if match[1] != "" {
			id, _ = strconv.ParseInt(match[1], 10, 64)
		}
		index := 1
		if match[2] != "" {
			parsed, err := strconv.Atoi(match[2])
			if err != nil || parsed < 1 {
				return token
			}
			index = parsed
		}
		if value, ok := values[id].Effects[index]; ok && value.Radius > 0 {
			return formatDescriptionNumber(value.Radius)
		}
		return token
	})
	if currentSpellID > 0 {
		text = currentDurationToken.ReplaceAllStringFunc(text, func(token string) string {
			if duration := values[currentSpellID].DurationMS; duration != 0 {
				return formatDescriptionDuration(duration, locale)
			}
			return token
		})
		text = currentDurationWithIndexToken.ReplaceAllStringFunc(text, func(token string) string {
			if duration := values[currentSpellID].DurationMS; duration != 0 {
				return formatDescriptionDuration(duration, locale)
			}
			return token
		})
		text = currentEffectToken.ReplaceAllStringFunc(text, func(token string) string {
			match := currentEffectToken.FindStringSubmatch(token)
			index, _ := strconv.Atoi(match[1])
			if value, ok := spellEffectAt(values[currentSpellID], index); ok {
				if formatted, resolved := formatSpellEffect(value, "", 0); resolved {
					return formatted
				}
			}
			return token
		})
		text = currentOvertimeEffectToken.ReplaceAllStringFunc(text, func(token string) string {
			match := currentOvertimeEffectToken.FindStringSubmatch(token)
			index, _ := strconv.Atoi(match[1])
			if value, ok := spellEffectAt(values[currentSpellID], index); ok {
				if formatted, resolved := formatSpellEffect(value, "", 0); resolved {
					return formatted
				}
			}
			return token
		})
		text = currentCapitalEffectToken.ReplaceAllStringFunc(text, func(token string) string {
			match := currentCapitalEffectToken.FindStringSubmatch(token)
			index, _ := strconv.Atoi(match[1])
			if value, ok := spellEffectAt(values[currentSpellID], index); ok {
				if formatted, resolved := formatSpellEffect(value, "", 0); resolved {
					return formatted
				}
			}
			return token
		})
		text = currentMaxDurationToken.ReplaceAllStringFunc(text, func(token string) string {
			if duration := values[currentSpellID].MaxDurationMS; duration != 0 {
				return formatDescriptionDuration(duration, locale)
			}
			return token
		})
		text = currentMaxStacksToken.ReplaceAllStringFunc(text, func(token string) string {
			if stacks := values[currentSpellID].MaxStacks; stacks > 0 {
				return strconv.FormatInt(stacks, 10)
			}
			return token
		})
	}
	text = spellTickToken.ReplaceAllStringFunc(text, func(token string) string {
		match := spellTickToken.FindStringSubmatch(token)
		spellID := currentSpellID
		if match[1] != "" {
			spellID, _ = strconv.ParseInt(match[1], 10, 64)
		}
		index, _ := strconv.Atoi(match[2])
		if value, ok := values[spellID].Effects[index]; ok && value.AmplitudeMS > 0 {
			return formatDescriptionDuration(value.AmplitudeMS, locale)
		}
		return token
	})
	return sanitizeUnresolvedDescriptionTemplates(resolvePlural(text, locale), locale)
}

func sanitizeUnresolvedDescriptionTemplates(text, locale string) string {
	value := func() string {
		if locale == "ru_RU" {
			return "значение, определяемое игрой"
		}
		return "a game-defined value"
	}
	text = unresolvedTemplateExpression.ReplaceAllStringFunc(text, func(token string) string {
		return value()
	})
	return unresolvedTemplateToken.ReplaceAllStringFunc(text, func(token string) string {
		lower := strings.ToLower(token)
		switch {
		case strings.HasPrefix(lower, "$@spelldesc"):
			if locale == "ru_RU" {
				return "эффект связанного заклинания"
			}
			return "the linked spell's effect"
		case strings.HasSuffix(lower, "t"):
			if locale == "ru_RU" {
				return "интервал, определяемый эффектом"
			}
			return "an effect-defined interval"
		case strings.HasSuffix(lower, "u"):
			if locale == "ru_RU" {
				return "максимальное число эффектов"
			}
			return "the maximum stack count"
		case strings.HasSuffix(lower, "x"):
			if locale == "ru_RU" {
				return "число, определяемое эффектом"
			}
			return "an effect-defined number"
		default:
			return value()
		}
	})
}

// spellEffectAt translates the DB2 zero-based effect index to the
// user-facing spell-template convention. Blizzard templates normally use
// `$s1` for EffectIndex 0, but some Midnight records use `$s0`; both refer to
// that first effect. Values are stored with the template index (EffectIndex +
// 1), so preserve all other indexes and only apply the documented zero alias.
func spellEffectAt(value spellDescriptionValues, index int) (spellEffectValue, bool) {
	if index == 0 {
		index = 1
	}
	effect, ok := value.Effects[index]
	return effect, ok
}

// resolvePlural collapses Blizzard `$lone:few:many;` plural templates. English
// keeps the first form; Russian picks the form for the number that precedes
// the token (1 / 2–4 / 5+ with the 11–14 exception).
func resolvePlural(text, locale string) string {
	if locale != "ru_RU" {
		return spellPluralToken.ReplaceAllString(text, "$1")
	}
	text = russianPluralWithCount.ReplaceAllStringFunc(text, func(token string) string {
		match := russianPluralWithCount.FindStringSubmatch(token)
		count, _ := strconv.Atoi(match[1])
		forms := [3]string{match[2], match[3], match[4]}
		mod10, mod100 := count%10, count%100
		index := 2
		if mod10 == 1 && mod100 != 11 {
			index = 0
		} else if mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20) {
			index = 1
		}
		return match[1] + " " + forms[index]
	})
	return spellPluralToken.ReplaceAllString(text, "$1")
}

var russianPluralWithCount = regexp.MustCompile(`(\d+)\s+\$l([^:;]*):([^:;]*):([^;]*);`)

// resolveConditionalDescriptionTokens keeps both branches of a Blizzard
// conditional in the public text. The active branch depends on a player's
// known spell/aura and cannot be selected from static DB2 data, so silently
// choosing one would make the catalog factually wrong. The source condition
// is still made readable and branch contents continue through normal value
// substitution below.
func resolveConditionalDescriptionTokens(text string, currentSpellID int64, values map[int64]spellDescriptionValues, locale string) string {
	for {
		start := strings.Index(text, "$?")
		if start < 0 {
			return text
		}
		match := spellConditionalToken.FindStringSubmatch(text[start:])
		if len(match) != 2 {
			return text
		}
		prefixLen := len(match[0])
		open := start + prefixLen
		if open >= len(text) || text[open] != '[' {
			return text
		}
		trueText, next, ok := bracketText(text, open)
		if !ok || next >= len(text) || text[next] != '[' {
			return text
		}
		falseText, end, ok := bracketText(text, next)
		if !ok {
			return text
		}
		condition := match[1]
		trueText = resolveConditionalDescriptionTokens(trueText, currentSpellID, values, locale)
		falseText = resolveConditionalDescriptionTokens(falseText, currentSpellID, values, locale)
		trueText = resolveDescriptionTextWithoutConditionals(trueText, currentSpellID, values, locale)
		falseText = resolveDescriptionTextWithoutConditionals(falseText, currentSpellID, values, locale)
		label := conditionalLabel(condition, values)
		replacement := formatConditionalDescription(label, trueText, falseText, locale)
		if start > 0 {
			previous := rune(text[start-1])
			if !unicode.IsSpace(previous) && previous != '(' && previous != '[' {
				replacement = " " + replacement
			}
		}
		text = text[:start] + replacement + text[end:]
	}
}

// resolveAlternativeConditionalDescriptionTokens expands the three-way
// conditional form used by class-agnostic stat effects. Static catalog pages
// cannot know the reader's class, so retain every outcome in readable text
// instead of leaking Blizzard's client-side `$?(...)` source expression.
func resolveAlternativeConditionalDescriptionTokens(text, locale string) string {
	return spellAlternativeConditionalToken.ReplaceAllStringFunc(text, func(token string) string {
		match := spellAlternativeConditionalToken.FindStringSubmatch(token)
		if len(match) != 6 {
			return token
		}
		if locale == "ru_RU" {
			return fmt.Sprintf("если выполняется условие «%s»: %s; иначе, если «%s»: %s; иначе: %s", match[1], match[2], match[3], match[4], match[5])
		}
		return fmt.Sprintf("if «%s»: %s; otherwise, if «%s»: %s; otherwise: %s", match[1], match[2], match[3], match[4], match[5])
	})
}

func conditionalSpellID(condition string) (int64, bool) {
	match := spellConditionalSpellID.FindStringSubmatch(strings.ToLower(strings.TrimSpace(condition)))
	if len(match) != 2 {
		return 0, false
	}
	id, err := strconv.ParseInt(match[1], 10, 64)
	return id, err == nil && id > 0
}

func conditionalLabel(condition string, values map[int64]spellDescriptionValues) string {
	condition = strings.TrimSpace(condition)
	if id, ok := conditionalSpellID(condition); ok {
		if value := values[id]; value.Name != "" {
			return value.Name
		}
		return fmt.Sprintf("spell #%d", id)
	}
	return "condition " + condition
}

func resolveDescriptionTextWithoutConditionals(text string, currentSpellID int64, values map[int64]spellDescriptionValues, locale string) string {
	// Branches can contain ordinary DB2 variables. Calling the full resolver
	// would recurse into this function only when another conditional exists;
	// those nested conditionals were already handled above.
	return spellDescriptionToken.ReplaceAllStringFunc(text, func(token string) string {
		match := spellDescriptionToken.FindStringSubmatch(token)
		id, _ := strconv.ParseInt(match[1], 10, 64)
		if value := values[id]; value.Description != "" && value.Description != token {
			return value.Description
		}
		return token
	})
}

func bracketText(text string, open int) (string, int, bool) {
	if open < 0 || open >= len(text) || text[open] != '[' {
		return "", open, false
	}
	depth := 0
	for index := open; index < len(text); index++ {
		switch text[index] {
		case '[':
			depth++
		case ']':
			depth--
			if depth == 0 {
				return text[open+1 : index], index + 1, true
			}
		}
	}
	return "", open, false
}

func formatConditionalDescription(label, trueText, falseText, locale string) string {
	switch {
	case trueText != "" && falseText != "":
		if locale == "ru_RU" {
			return fmt.Sprintf("Если доступно «%s»: %s; иначе: %s", label, trueText, falseText)
		}
		return fmt.Sprintf("If «%s»: %s; otherwise: %s", label, trueText, falseText)
	case trueText != "":
		if locale == "ru_RU" {
			return fmt.Sprintf("Если доступно «%s»: %s", label, trueText)
		}
		return fmt.Sprintf("If «%s»: %s", label, trueText)
	case falseText != "":
		if locale == "ru_RU" {
			return fmt.Sprintf("Если недоступно «%s»: %s", label, falseText)
		}
		return fmt.Sprintf("If «%s» is unavailable: %s", label, falseText)
	default:
		return ""
	}
}

func formatDescriptionNumber(value float64) string {
	if math.Abs(value-math.Round(value)) < 0.000001 {
		return strconv.FormatInt(int64(math.Round(value)), 10)
	}
	return strings.TrimRight(strings.TrimRight(strconv.FormatFloat(value, 'f', 4, 64), "0"), ".")
}

func formatSpellEffect(value spellEffectValue, operator string, operand float64) (string, bool) {
	operations := ""
	if operator != "" {
		operations = operator + formatDescriptionNumber(operand)
	}
	return formatSpellEffectOperations(value, operations)
}

// formatSpellEffectOperations evaluates the left-to-right arithmetic used by
// Blizzard `${$s1/100*5}` templates. Keeping the unit suffix when the source
// is a spell- or attack-power coefficient prevents the catalog from turning a
// player-dependent value into a made-up flat number.
func formatSpellEffectOperations(value spellEffectValue, operations string) (string, bool) {
	apply := func(number float64) (float64, bool) {
		for _, match := range spellValueOperation.FindAllStringSubmatch(operations, -1) {
			operand, err := strconv.ParseFloat(match[2], 64)
			if err != nil || (match[1] == "/" && operand == 0) {
				return 0, false
			}
			switch match[1] {
			case "/":
				number /= operand
			case "*":
				number *= operand
			case "+":
				number += operand
			case "-":
				number -= operand
			}
		}
		return number, true
	}
	if math.Abs(value.BasePoints) > 0.000001 {
		resolved, ok := apply(value.BasePoints)
		if !ok {
			return "", false
		}
		return formatDescriptionNumber(resolved), true
	}
	if math.Abs(value.Coefficient) > 0.000001 {
		resolved, ok := apply(value.Coefficient)
		if !ok {
			return "", false
		}
		return formatDescriptionNumber(resolved) + " × SP", true
	}
	if math.Abs(value.AttackPowerCoefficient) > 0.000001 {
		resolved, ok := apply(value.AttackPowerCoefficient)
		if !ok {
			return "", false
		}
		return formatDescriptionNumber(resolved) + " × AP", true
	}
	return "", false
}

func pointerFloat(value *float64) float64 {
	if value == nil {
		return 0
	}
	return *value
}

func formatDescriptionDuration(milliseconds int64, locale string) string {
	if milliseconds%60000 == 0 {
		value := milliseconds / 60000
		if locale == "ru_RU" {
			return fmt.Sprintf("%d мин", value)
		}
		return fmt.Sprintf("%d min", value)
	}
	seconds := float64(milliseconds) / 1000
	if locale == "ru_RU" {
		return fmt.Sprintf("%s сек", formatDescriptionNumber(seconds))
	}
	return fmt.Sprintf("%s sec", formatDescriptionNumber(seconds))
}

func descriptionLocale(text, requested string) string {
	if requested != "ru_RU" {
		return "en_US"
	}
	for _, character := range text {
		if unicode.In(character, unicode.Cyrillic) {
			return "ru_RU"
		}
	}
	return "en_US"
}

func nestedValue(payload map[string]any, path ...string) any {
	var current any = payload
	for _, key := range path {
		object, ok := current.(map[string]any)
		if !ok {
			return nil
		}
		current = object[key]
	}
	return current
}

func int64Value(value any) int64 {
	switch typed := value.(type) {
	case float64:
		return int64(typed)
	case int64:
		return typed
	case int:
		return int64(typed)
	case string:
		parsed, _ := strconv.ParseInt(typed, 10, 64)
		return parsed
	default:
		return 0
	}
}

// Raw DB2 is the fallback when an imported spell lacks its derived effect rows.
// Never cross builds or overwrite a normalized slot.
const descriptionEffectRows = `
 SELECT effect_index,base_points,coefficient,attack_power_coefficient,amplitude_ms,attributes
 FROM catalog_spell_effects WHERE spell_version_id=version.id AND difficulty_id=0 AND source='db2'
 UNION ALL
 SELECT (raw.payload->>'EffectIndex')::int,
  NULLIF(raw.payload->>'EffectBasePointsF','')::numeric,
  COALESCE(NULLIF(NULLIF(raw.payload->>'EffectBonusCoefficient','')::numeric,0),NULLIF(raw.payload->>'Coefficient','')::numeric),
  NULLIF(raw.payload->>'BonusCoefficientFromAP','')::numeric,
  NULLIF(raw.payload->>'EffectAuraPeriod','')::int,
  jsonb_build_object('misc_value_0',raw.payload->>'EffectMiscValue_0',
    'radius_index_0',raw.payload->>'EffectRadiusIndex_0','radius_index_1',raw.payload->>'EffectRadiusIndex_1')
 FROM catalog_db2_rows raw
 WHERE raw.build_id=version.build_id AND raw.table_name='SpellEffect' AND raw.locale='en_US'
  AND raw.payload ? 'SpellID'
  AND (NULLIF(raw.payload->>'SpellID',''))::bigint=entity.external_id
  AND COALESCE(NULLIF(raw.payload->>'DifficultyID','')::int,0)=0
  AND NOT EXISTS (SELECT 1 FROM catalog_spell_effects normalized
   WHERE normalized.spell_version_id=version.id AND normalized.difficulty_id=0 AND normalized.source='db2'
    AND normalized.effect_index=(raw.payload->>'EffectIndex')::int)
`

// Enchantment $k slots are not spell $s slots. Only explicit, unscaled numeric
// values from the socket projection may replace them.
func resolveStaticGemText(text string, block map[string]any) string {
	stats, _ := block["stats"].([]any)
	for _, raw := range stats {
		stat, _ := raw.(map[string]any)
		index, hasIndex := stat["index"]
		value, ok := stat["value"].(float64)
		if !hasIndex || !ok || math.IsNaN(value) || math.IsInf(value, 0) {
			continue
		}
		token := regexp.MustCompile(`\$k` + strconv.FormatInt(int64Value(index)+1, 10) + `\b`)
		text = token.ReplaceAllString(text, strconv.FormatFloat(value, 'f', -1, 64))
	}
	return text
}
