package adminpanel

import "testing"

func TestManualRefreshScope(t *testing.T) {
	for _, slug := range []string{"tierlist-pvp-ladder", "tierlist-wythic", "mplus-leaderboard-tw", "mplus-runs-raiderio"} {
		if jobFor(slug, "2026-12-19") == nil {
			t.Error(slug)
		}
	}
	for _, slug := range []string{"unknown", "tierlist-archon", "mplus-leaderboard-any", "tierlist-icyveins"} {
		if jobFor(slug, "2026-12-19") != nil {
			t.Error(slug)
		}
	}
}
