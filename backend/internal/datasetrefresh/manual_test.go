package datasetrefresh

import "testing"

func TestManualRefreshScope(t *testing.T) {
	for _, slug := range []string{"tierlist-pvp-ladder", "tierlist-wythic", "mplus-leaderboard-tw", "mplus-runs-raiderio"} {
		if manualJob(slug, "2026-12-19") == nil {
			t.Error(slug)
		}
	}
	for _, slug := range []string{"unknown", "tierlist-archon", "mplus-leaderboard-any", "tierlist-icyveins"} {
		if manualJob(slug, "2026-12-19") != nil {
			t.Error(slug)
		}
	}
}

func TestManualQueueScope(t *testing.T) {
	for slug, want := range map[string]string{"mplus-leaderboard-eu": "leaderboard", "mplus-leaderboard-tw": "leaderboard", "tierlist-wythic": "tierlist-wythic", "unknown": ""} {
		job, queue, key := ManualRefresh(slug, "2026-12-19")
		if key != want || (want == "") != (job == nil) || (job != nil && queue != QueueName) {
			t.Errorf("unexpected manual routing for %q: %v %q %q", slug, job, queue, key)
		}
	}
}
