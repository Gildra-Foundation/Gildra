package catalog

import (
	"regexp"
	"slices"
	"strconv"
	"strings"
)

// Some published localizations already contain a rolled example, even though
// the spell has only a coefficient or a trigger. We cannot compute a player's
// damage from it. Report the two observations from this version together and
// explicitly distinguish their span from an in-game minimum and maximum.
var (
	damageEN        = regexp.MustCompile(`(?i)(?:^|[\s(])([0-9]{1,3}(?:,[0-9]{3})+|[0-9]+)\s+(?:(?:frost|fire|nature|arcane|shadow|holy|physical|chaos)\s+)?damage\b`)
	damageRU        = regexp.MustCompile(`(?i)(?:^|[\s(])([0-9]{1,3}(?:[ \x{00A0}\x{202F}][0-9]{3})+|[0-9]+)\s+ед\.\s+урона`)
	healingEN       = regexp.MustCompile(`(?i)\bheal(?:s|ing)?(?:\s+[a-z']+){0,6}\s+for\s+([0-9]{1,3}(?:,[0-9]{3})+|[0-9]+)(?:$|[.!,;)](?:\s|$)|\s+(?:health|over|every|and)\b)`)
	healingRU       = regexp.MustCompile(`(?i)(?:^|[\s(])([0-9]{1,3}(?:[ \x{00A0}\x{202F}][0-9]{3})+|[0-9]+)\s+ед\.\s+здоровья`)
	remainingValues = regexp.MustCompile(`[0-9]+`)
)

type spellSample struct {
	before, after string
	amount        int
}

func singleAmount(text string, pattern *regexp.Regexp) (spellSample, bool) {
	matches := pattern.FindAllStringSubmatchIndex(text, 2)
	if len(matches) != 1 || strings.Contains(text, "$") {
		return spellSample{}, false
	}
	start, end := matches[0][2], matches[0][3]
	before := strings.TrimSpace(text[:start])
	if strings.HasSuffix(before, "-") || strings.HasSuffix(before, "–") || strings.HasSuffix(before, "—") {
		return spellSample{}, false
	}
	digits := strings.NewReplacer(",", "", " ", "", "\u00a0", "", "\u202f", "").Replace(text[start:end])
	value, err := strconv.Atoi(digits)
	return spellSample{text[:start], text[end:], value}, err == nil && value > 0
}

// Compare one unambiguous flat damage amount only. Other numbers (duration,
// percentages, target count) must match; never pair values by position.
func bilingualDamage(en, ru string) (string, string, bool) {
	a, ok := singleAmount(en, damageEN)
	if !ok {
		return en, ru, false
	}
	b, ok := singleAmount(ru, damageRU)
	if !ok || a.amount == b.amount || !slices.Equal(remainingValues.FindAllString(a.before+a.after, -1), remainingValues.FindAllString(b.before+b.after, -1)) {
		return en, ru, false
	}
	span := strconv.Itoa(min(a.amount, b.amount)) + "–" + strconv.Itoa(max(a.amount, b.amount))
	return a.before + span + a.after + " The range compares the English and Russian descriptions of this build. Actual damage may vary.",
		b.before + span + b.after + " Диапазон показывает расхождение в английском и русском описаниях этой версии игры. Фактический урон может отличаться.", true
}

// Do not turn two healing examples into a game range. Label the source of each
// value, only for a single heal with matching duration and other quantities.
func bilingualSpellValues(en, ru string) (string, string, bool) {
	if english, russian, changed := bilingualDamage(en, ru); changed {
		return english, russian, true
	}
	a, ok := singleAmount(en, healingEN)
	if !ok || damageEN.MatchString(en) || damageRU.MatchString(ru) {
		return en, ru, false
	}
	b, ok := singleAmount(ru, healingRU)
	if !ok || a.amount == b.amount || !slices.Equal(remainingValues.FindAllString(a.before+a.after, -1), remainingValues.FindAllString(b.before+b.after, -1)) {
		return en, ru, false
	}
	pair := "(EN " + strconv.Itoa(a.amount) + " / RU " + strconv.Itoa(b.amount) + ")"
	return a.before + pair + a.after + " The English and Russian descriptions give different healing values for this version.",
		b.before + pair + b.after + " Для этой версии в английском и русском описаниях указано разное количество исцеления.", true
}

func reconcileSpellValues(entity *Entity) {
	if entity == nil || entity.Type != "spell" || entity.Product != "wow" || entity.BuildID == nil {
		return
	}
	en, ru := entity.Localizations["en_US"], entity.Localizations["ru_RU"]
	enText, ruText, changed := bilingualSpellValues(en.ResolvedDescription, ru.ResolvedDescription)
	if !changed {
		return
	}
	original := entity.Localizations[entity.Locale].ResolvedDescription
	if entity.ResolvedDescription != original || original == "" {
		return
	}
	en.ResolvedDescription, ru.ResolvedDescription = enText, ruText
	entity.Localizations["en_US"], entity.Localizations["ru_RU"] = en, ru
	resolved := entity.Localizations[entity.Locale].ResolvedDescription
	entity.ResolvedDescription, entity.Description = resolved, resolved
	if entity.Tooltip == nil {
		return
	}
	entity.Tooltip.PlainText = strings.ReplaceAll(entity.Tooltip.PlainText, original, resolved)
	for _, block := range entity.Tooltip.Blocks {
		if block["type"] == "description" {
			block["text"] = resolved
			break
		}
	}
}
