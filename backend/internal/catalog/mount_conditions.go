package catalog

import "strings"

// Mount speed clauses describe different travel modes. The reader's current
// movement is unknown, so retain every mode, including any alternative text.
func describeCondition(condition, yes, no string, values map[int64]spellDescriptionValues, locale string) string {
	var en, ru string
	switch strings.ToLower(condition) {
	case "j1g":
		en, ru = "On the ground", "На земле"
	case "j1f":
		en, ru = "In flight", "В полёте"
	case "j1s":
		en, ru = "While swimming", "При плавании"
	default:
		return formatConditionalDescription(conditionalLabel(condition, values), yes, no, locale)
	}
	label := en
	if locale == "ru_RU" {
		label = ru
	}
	if strings.TrimSpace(no) != "" {
		return formatConditionalDescription(label, yes, no, locale)
	}
	if strings.TrimSpace(yes) == "" {
		return ""
	}
	// The usual clauses already name the mode, e.g. "Increases flight speed".
	if strings.Contains(yes, " speed") || strings.Contains(yes, "Скорость ") {
		return yes
	}
	return label + ": " + yes
}

// Resolve actual values first. When a speed depends on client state the
// percent sign is part of the missing quantity, not the remaining effect.
func readableSpeedEffects(text string) string {
	if !strings.Contains(text, "%") {
		return text
	}
	text = strings.ReplaceAll(text, " speed by a game-defined value%", " speed")
	return strings.ReplaceAll(text, " повышена на значение, определяемое игрой%", " повышена")
}
