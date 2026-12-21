package datasetrefresh

import "github.com/riverqueue/river"

// ManualRefresh resolves an allowed console request and its shared cooldown scope.
func ManualRefresh(slug, date string) (river.JobArgs, string, string) {
	job := manualJob(slug, date)
	if job == nil {
		return nil, "", ""
	}
	if job.Kind() == (MythicPlusLeaderboardRefreshArgs{}).Kind() {
		return job, QueueName, "leaderboard"
	}
	return job, QueueName, slug
}

func manualJob(slug, date string) river.JobArgs {
	switch slug {
	case "tierlist-wowhead":
		return RefreshArgs{ScheduledFor: date}
	case "tierlist-wowgg":
		return WowGGRefreshArgs{ScheduledFor: date}
	case "tierlist-ugg":
		return UggRefreshArgs{ScheduledFor: date}
	case "tierlist-mythicstats":
		return MythicStatsRefreshArgs{ScheduledFor: date}
	case "tierlist-mythistone-sim":
		return SimTierRefreshArgs{ScheduledFor: date}
	case "mplus-runs-raiderio":
		return MythicPlusRunsRefreshArgs{ScheduledFor: date}
	case "mplus-meta-mythicstats":
		return MythicPlusMetaRefreshArgs{ScheduledFor: date}
	case "mplus-leaderboard-eu", "mplus-leaderboard-us", "mplus-leaderboard-kr", "mplus-leaderboard-tw":
		return MythicPlusLeaderboardRefreshArgs{ScheduledFor: date}
	}
	for _, cfg := range PayloadTierDatasets {
		if cfg.Slug == slug {
			return PayloadTierRefreshArgs{ScheduledFor: date, Dataset: slug}
		}
	}
	return nil
}
