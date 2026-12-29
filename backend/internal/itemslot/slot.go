// Package itemslot treats the numeric DB2 inventory types and the named
// Blizzard API inventory types as the same equipment slots.
package itemslot

import (
	"strconv"
	"strings"
)

var codes = map[int][]string{
	1: {"HEAD"}, 2: {"NECK"}, 3: {"SHOULDER", "SHOULDERS"}, 5: {"CHEST", "ROBE", "20"},
	6: {"WAIST"}, 7: {"LEGS"}, 8: {"FEET"}, 9: {"WRIST", "WRISTS"}, 10: {"HAND", "HANDS"},
	11: {"FINGER"}, 12: {"TRINKET"}, 16: {"CLOAK"}, 23: {"HOLDABLE"},
}

var byPath = map[string]int{
	"equipment/slots/head": 1, "equipment/slots/shoulder": 3, "equipment/slots/chest": 5,
	"equipment/slots/waist": 6, "equipment/slots/legs": 7, "equipment/slots/feet": 8,
	"equipment/slots/wrist": 9, "equipment/slots/hands": 10,
	"equipment/accessories/neck": 2, "equipment/accessories/back": 16, "equipment/accessories/finger": 11,
	"equipment/accessories/trinkets": 12, "equipment/accessories/off-hand": 23,
}

func Values(code int) []string {
	return append([]string{strconv.Itoa(code)}, codes[code]...)
}

func Code(value string) int {
	value = strings.ToUpper(strings.TrimSpace(value))
	for code, aliases := range codes {
		for _, alias := range aliases {
			if alias == value {
				return code
			}
		}
	}
	code, _ := strconv.Atoi(value)
	return code
}

// SplitFilters uses the published item's own slot even when a taxonomy built
// before named types were supported has only a handful of assignments. Like
// all facets, multiple slots intersect (two different slots match nothing).
func SplitFilters(kind string, paths []string) (remaining, inventory []string) {
	if kind != "item" {
		return paths, nil
	}
	var slot int
	for _, path := range paths {
		code, ok := byPath[path]
		if !ok {
			remaining = append(remaining, path)
			continue
		}
		if slot != 0 && code != slot {
			return remaining, []string{}
		}
		slot = code
	}
	if slot != 0 {
		inventory = Values(slot)
	}
	return remaining, inventory
}
