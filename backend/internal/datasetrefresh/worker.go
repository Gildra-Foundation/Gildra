package datasetrefresh

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"strings"
	"time"

	"github.com/riverqueue/river"
)

const (
	QueueName              = "datasets"
	refreshPath            = "/internal/v1/datasets/tierlist-wowhead/refresh"
	archonRefreshPath      = "/internal/v1/datasets/tierlist-archon/refresh"
	wowGGRefreshPath       = "/internal/v1/datasets/tierlist-wowgg/refresh"
	icyVeinsRefreshPath    = "/internal/v1/datasets/tierlist-icyveins/refresh"
	mplusMetaRefreshPath   = "/internal/v1/datasets/mplus-meta-mythicstats/refresh"
	mythicStatsRefreshPath = "/internal/v1/datasets/tierlist-mythicstats/refresh"
	uggRefreshPath         = "/internal/v1/datasets/tierlist-ugg/refresh"
	mplusRunsRefreshPath   = "/internal/v1/datasets/mplus-runs-raiderio/refresh"
)

type RefreshArgs struct {
	ScheduledFor string `json:"scheduled_for" river:"unique"`
}

func (RefreshArgs) Kind() string { return "dataset_tierlist_wowhead_refresh" }

type ArchonRefreshArgs struct {
	ScheduledFor string `json:"scheduled_for" river:"unique"`
}

func (ArchonRefreshArgs) Kind() string { return "dataset_tierlist_archon_refresh" }

type WowGGRefreshArgs struct {
	ScheduledFor string `json:"scheduled_for" river:"unique"`
}

func (WowGGRefreshArgs) Kind() string { return "dataset_tierlist_wowgg_refresh" }

type MythicStatsRefreshArgs struct {
	ScheduledFor string `json:"scheduled_for" river:"unique"`
}

func (MythicStatsRefreshArgs) Kind() string { return "dataset_tierlist_mythicstats_refresh" }

type UggRefreshArgs struct {
	ScheduledFor string `json:"scheduled_for" river:"unique"`
}

func (UggRefreshArgs) Kind() string { return "dataset_tierlist_ugg_refresh" }

type MythicPlusMetaRefreshArgs struct {
	ScheduledFor string `json:"scheduled_for" river:"unique"`
}

func (MythicPlusMetaRefreshArgs) Kind() string { return "dataset_mplus_meta_mythicstats_refresh" }

type IcyVeinsRefreshArgs struct {
	ScheduledFor string `json:"scheduled_for" river:"unique"`
}

func (IcyVeinsRefreshArgs) Kind() string { return "dataset_tierlist_icyveins_refresh" }

type Client interface {
	Do(*http.Request) (*http.Response, error)
}

type Worker struct {
	river.WorkerDefaults[RefreshArgs]
	httpClient Client
	endpoint   string
}

type ArchonWorker struct {
	river.WorkerDefaults[ArchonRefreshArgs]
	httpClient Client
	endpoint   string
}

type WowGGWorker struct {
	river.WorkerDefaults[WowGGRefreshArgs]
	httpClient Client
	endpoint   string
}

type MythicStatsWorker struct {
	river.WorkerDefaults[MythicStatsRefreshArgs]
	httpClient Client
	endpoint   string
}

type UggWorker struct {
	river.WorkerDefaults[UggRefreshArgs]
	httpClient Client
	endpoint   string
}

type MythicPlusMetaWorker struct {
	river.WorkerDefaults[MythicPlusMetaRefreshArgs]
	httpClient Client
	endpoint   string
}

type IcyVeinsWorker struct {
	river.WorkerDefaults[IcyVeinsRefreshArgs]
	httpClient Client
	endpoint   string
}

func NewWorker(httpClient Client, baseURL string) *Worker {
	return &Worker{
		httpClient: httpClient,
		endpoint:   strings.TrimRight(baseURL, "/") + refreshPath,
	}
}

func NewArchonWorker(httpClient Client, baseURL string) *ArchonWorker {
	return &ArchonWorker{
		httpClient: httpClient,
		endpoint:   strings.TrimRight(baseURL, "/") + archonRefreshPath,
	}
}

func NewWowGGWorker(httpClient Client, baseURL string) *WowGGWorker {
	return &WowGGWorker{
		httpClient: httpClient,
		endpoint:   strings.TrimRight(baseURL, "/") + wowGGRefreshPath,
	}
}

func NewIcyVeinsWorker(httpClient Client, baseURL string) *IcyVeinsWorker {
	return &IcyVeinsWorker{
		httpClient: httpClient,
		endpoint:   strings.TrimRight(baseURL, "/") + icyVeinsRefreshPath,
	}
}

func NewMythicStatsWorker(httpClient Client, baseURL string) *MythicStatsWorker {
	return &MythicStatsWorker{
		httpClient: httpClient,
		endpoint:   strings.TrimRight(baseURL, "/") + mythicStatsRefreshPath,
	}
}

func NewUggWorker(httpClient Client, baseURL string) *UggWorker {
	return &UggWorker{
		httpClient: httpClient,
		endpoint:   strings.TrimRight(baseURL, "/") + uggRefreshPath,
	}
}

func NewMythicPlusMetaWorker(httpClient Client, baseURL string) *MythicPlusMetaWorker {
	return &MythicPlusMetaWorker{
		httpClient: httpClient,
		endpoint:   strings.TrimRight(baseURL, "/") + mplusMetaRefreshPath,
	}
}

func HTTPClient(timeout time.Duration) *http.Client {
	return &http.Client{Timeout: timeout}
}

func (w *Worker) Work(ctx context.Context, job *river.Job[RefreshArgs]) error {
	return requestRefresh(ctx, w.httpClient, w.endpoint, job.Args.ScheduledFor)
}

func (w *ArchonWorker) Work(ctx context.Context, job *river.Job[ArchonRefreshArgs]) error {
	return requestRefresh(ctx, w.httpClient, w.endpoint, job.Args.ScheduledFor)
}

func (w *WowGGWorker) Work(ctx context.Context, job *river.Job[WowGGRefreshArgs]) error {
	return requestRefresh(ctx, w.httpClient, w.endpoint, job.Args.ScheduledFor)
}

func (w *IcyVeinsWorker) Work(ctx context.Context, job *river.Job[IcyVeinsRefreshArgs]) error {
	return requestRefresh(ctx, w.httpClient, w.endpoint, job.Args.ScheduledFor)
}

func (w *MythicStatsWorker) Work(ctx context.Context, job *river.Job[MythicStatsRefreshArgs]) error {
	return requestRefresh(ctx, w.httpClient, w.endpoint, job.Args.ScheduledFor)
}

func (w *UggWorker) Work(ctx context.Context, job *river.Job[UggRefreshArgs]) error {
	return requestRefresh(ctx, w.httpClient, w.endpoint, job.Args.ScheduledFor)
}

func (w *MythicPlusMetaWorker) Work(ctx context.Context, job *river.Job[MythicPlusMetaRefreshArgs]) error {
	return requestRefresh(ctx, w.httpClient, w.endpoint, job.Args.ScheduledFor)
}

func requestRefresh(ctx context.Context, httpClient Client, endpoint, scheduledFor string) error {
	body, err := json.Marshal(struct {
		ScheduledFor string `json:"scheduled_for"`
		Trigger      string `json:"trigger"`
	}{ScheduledFor: scheduledFor, Trigger: "scheduled"})
	if err != nil {
		return fmt.Errorf("encode dataset refresh request: %w", err)
	}
	request, err := http.NewRequestWithContext(ctx, http.MethodPost, endpoint, bytes.NewReader(body))
	if err != nil {
		return fmt.Errorf("create dataset refresh request: %w", err)
	}
	request.Header.Set("Content-Type", "application/json")
	response, err := httpClient.Do(request)
	if err != nil {
		return fmt.Errorf("request dataset refresh: %w", err)
	}
	defer response.Body.Close()
	responseBody, readErr := io.ReadAll(io.LimitReader(response.Body, 64<<10))
	if readErr != nil {
		return fmt.Errorf("read dataset refresh response: %w", readErr)
	}
	if response.StatusCode < http.StatusOK || response.StatusCode >= http.StatusMultipleChoices {
		return fmt.Errorf("dataset refresh returned %s: %s", response.Status, strings.TrimSpace(string(responseBody)))
	}
	return nil
}

type DailySchedule struct {
	Hour   int
	Minute int
}

func (schedule DailySchedule) Next(current time.Time) time.Time {
	utc := current.UTC()
	next := time.Date(utc.Year(), utc.Month(), utc.Day(), schedule.Hour, schedule.Minute, 0, 0, time.UTC)
	if !next.After(utc) {
		next = next.AddDate(0, 0, 1)
	}
	return next
}

func PeriodicJob(now func() time.Time) *river.PeriodicJob {
	return river.NewPeriodicJob(
		DailySchedule{Hour: 3, Minute: 15},
		func() (river.JobArgs, *river.InsertOpts) {
			return RefreshArgs{ScheduledFor: now().UTC().Format(time.DateOnly)}, &river.InsertOpts{
				Queue:       QueueName,
				MaxAttempts: 6,
				UniqueOpts: river.UniqueOpts{
					ByArgs:   true,
					ByPeriod: 24 * time.Hour,
				},
			}
		},
		&river.PeriodicJobOpts{
			ID:         "tierlist-wowhead-daily",
			RunOnStart: true,
		},
	)
}

func ArchonPeriodicJob(now func() time.Time) *river.PeriodicJob {
	return river.NewPeriodicJob(
		DailySchedule{Hour: 4, Minute: 15},
		func() (river.JobArgs, *river.InsertOpts) {
			return ArchonRefreshArgs{ScheduledFor: now().UTC().Format(time.DateOnly)}, &river.InsertOpts{
				Queue:       QueueName,
				MaxAttempts: 6,
				UniqueOpts: river.UniqueOpts{
					ByArgs:   true,
					ByPeriod: 24 * time.Hour,
				},
			}
		},
		&river.PeriodicJobOpts{
			ID:         "tierlist-archon-daily",
			RunOnStart: true,
		},
	)
}

type IntervalSchedule struct {
	Interval time.Duration
}

func (schedule IntervalSchedule) Next(current time.Time) time.Time {
	// The collectors key snapshots by aligned UTC slots. A restart in an
	// already completed slot must not push the next run out by a full period.
	// Keep a minute clear of the boundary for early queue dispatch.
	next := current.UTC().Truncate(schedule.Interval).Add(time.Minute)
	if !next.After(current) {
		next = next.Add(schedule.Interval)
	}
	return next
}

func WowGGPeriodicJob(now func() time.Time) *river.PeriodicJob {
	return river.NewPeriodicJob(
		IntervalSchedule{Interval: 8 * time.Hour},
		func() (river.JobArgs, *river.InsertOpts) {
			return WowGGRefreshArgs{ScheduledFor: now().UTC().Format(time.DateOnly)}, &river.InsertOpts{
				Queue:       QueueName,
				MaxAttempts: 6,
				UniqueOpts: river.UniqueOpts{
					ByArgs:   true,
					ByPeriod: 8 * time.Hour,
				},
			}
		},
		&river.PeriodicJobOpts{
			ID:         "tierlist-wowgg-eight-hour",
			RunOnStart: true,
		},
	)
}

func IcyVeinsPeriodicJob(now func() time.Time) *river.PeriodicJob {
	return river.NewPeriodicJob(
		DailySchedule{Hour: 5, Minute: 15},
		func() (river.JobArgs, *river.InsertOpts) {
			return IcyVeinsRefreshArgs{ScheduledFor: now().UTC().Format(time.DateOnly)}, &river.InsertOpts{
				Queue:       QueueName,
				MaxAttempts: 6,
				UniqueOpts: river.UniqueOpts{
					ByArgs:   true,
					ByPeriod: 24 * time.Hour,
				},
			}
		},
		&river.PeriodicJobOpts{
			ID:         "tierlist-icyveins-daily",
			RunOnStart: true,
		},
	)
}

func MythicStatsPeriodicJob(now func() time.Time) *river.PeriodicJob {
	return river.NewPeriodicJob(
		DailySchedule{Hour: 6, Minute: 15},
		func() (river.JobArgs, *river.InsertOpts) {
			return MythicStatsRefreshArgs{ScheduledFor: now().UTC().Format(time.DateOnly)}, &river.InsertOpts{
				Queue:       QueueName,
				MaxAttempts: 6,
				UniqueOpts: river.UniqueOpts{
					ByArgs:   true,
					ByPeriod: 24 * time.Hour,
				},
			}
		},
		&river.PeriodicJobOpts{
			ID:         "tierlist-mythicstats-daily",
			RunOnStart: true,
		},
	)
}

// UggPeriodicJob refreshes u.gg every twelve hours; its public JSON is rebuilt
// several times a day and costs no proxy credits.
func UggPeriodicJob(now func() time.Time) *river.PeriodicJob {
	return river.NewPeriodicJob(
		IntervalSchedule{Interval: 12 * time.Hour},
		func() (river.JobArgs, *river.InsertOpts) {
			return UggRefreshArgs{ScheduledFor: now().UTC().Format(time.DateOnly)}, &river.InsertOpts{
				Queue:       QueueName,
				MaxAttempts: 6,
				UniqueOpts: river.UniqueOpts{
					ByArgs:   true,
					ByPeriod: 12 * time.Hour,
				},
			}
		},
		&river.PeriodicJobOpts{
			ID:         "tierlist-ugg-twelve-hour",
			RunOnStart: true,
		},
	)
}

// MythicPlusMetaPeriodicJob refreshes the mythicstats.com weekly meta every six
// hours; the collector keys runs by six-hour slot, so a retry inside the same
// slot reuses the run and an unchanged page publishes no new snapshot.
func MythicPlusMetaPeriodicJob(now func() time.Time) *river.PeriodicJob {
	return river.NewPeriodicJob(
		IntervalSchedule{Interval: 6 * time.Hour},
		func() (river.JobArgs, *river.InsertOpts) {
			return MythicPlusMetaRefreshArgs{ScheduledFor: now().UTC().Format(time.DateOnly)}, &river.InsertOpts{
				Queue:       QueueName,
				MaxAttempts: 4,
				UniqueOpts: river.UniqueOpts{
					ByArgs:   true,
					ByPeriod: 6 * time.Hour,
				},
			}
		},
		&river.PeriodicJobOpts{
			ID:         "mplus-meta-mythicstats-six-hour",
			RunOnStart: true,
		},
	)
}

type MythicPlusRunsRefreshArgs struct {
	ScheduledFor string `json:"scheduled_for" river:"unique"`
}

func (MythicPlusRunsRefreshArgs) Kind() string { return "dataset_mplus_runs_raiderio_refresh" }

type MythicPlusRunsWorker struct {
	river.WorkerDefaults[MythicPlusRunsRefreshArgs]
	httpClient Client
	endpoint   string
}

// NewMythicPlusRunsWorker asks the scraper to collect the Raider.IO run sample
// (about 310 polite API requests, roughly six minutes, zero paid credits).
func NewMythicPlusRunsWorker(httpClient Client, baseURL string) *MythicPlusRunsWorker {
	return &MythicPlusRunsWorker{
		httpClient: httpClient,
		endpoint:   strings.TrimRight(baseURL, "/") + mplusRunsRefreshPath,
	}
}

func (w *MythicPlusRunsWorker) Work(ctx context.Context, job *river.Job[MythicPlusRunsRefreshArgs]) error {
	return requestRefresh(ctx, w.httpClient, w.endpoint, job.Args.ScheduledFor)
}

// MythicPlusRunsPeriodicJob refreshes the Raider.IO run sample every twelve
// hours; the collector keys runs by twelve-hour slot, so a retry inside the
// same slot reuses the run.
func MythicPlusRunsPeriodicJob(now func() time.Time) *river.PeriodicJob {
	return river.NewPeriodicJob(
		IntervalSchedule{Interval: 12 * time.Hour},
		func() (river.JobArgs, *river.InsertOpts) {
			return MythicPlusRunsRefreshArgs{ScheduledFor: now().UTC().Format(time.DateOnly)}, &river.InsertOpts{
				Queue:       QueueName,
				MaxAttempts: 3,
				UniqueOpts: river.UniqueOpts{
					ByArgs:   true,
					ByPeriod: 12 * time.Hour,
				},
			}
		},
		&river.PeriodicJobOpts{
			ID:         "mplus-runs-raiderio-twelve-hour",
			RunOnStart: true,
		},
	)
}

const mplusLeaderboardRefreshPath = "/internal/v1/datasets/mplus-leaderboard/refresh"

type MythicPlusLeaderboardRefreshArgs struct {
	ScheduledFor string `json:"scheduled_for" river:"unique"`
}

func (MythicPlusLeaderboardRefreshArgs) Kind() string { return "dataset_mplus_leaderboard_refresh" }

// MythicPlusLeaderboardWorker asks the dataset worker to start the crawl of the
// four regional Mythic+ leaderboards. The crawl runs in the background there
// (one to two hours at the polite Blizzard API rate) and publishes each region
// on its own; this request only starts it.
type MythicPlusLeaderboardWorker struct {
	river.WorkerDefaults[MythicPlusLeaderboardRefreshArgs]
	httpClient Client
	endpoint   string
}

func NewMythicPlusLeaderboardWorker(httpClient Client, baseURL string) *MythicPlusLeaderboardWorker {
	return &MythicPlusLeaderboardWorker{
		httpClient: httpClient,
		endpoint:   strings.TrimRight(baseURL, "/") + mplusLeaderboardRefreshPath,
	}
}

func (w *MythicPlusLeaderboardWorker) Work(ctx context.Context, job *river.Job[MythicPlusLeaderboardRefreshArgs]) error {
	return requestRefresh(ctx, w.httpClient, w.endpoint, job.Args.ScheduledFor)
}

// MythicPlusLeaderboardPeriodicJob starts a leaderboard crawl every twelve
// hours; the collector keys runs by twelve-hour slot, so a retry inside the
// slot is a no-op and an unchanged region publishes no new snapshot.
func MythicPlusLeaderboardPeriodicJob(now func() time.Time) *river.PeriodicJob {
	return river.NewPeriodicJob(
		IntervalSchedule{Interval: 12 * time.Hour},
		func() (river.JobArgs, *river.InsertOpts) {
			return MythicPlusLeaderboardRefreshArgs{ScheduledFor: now().UTC().Format(time.DateOnly)}, &river.InsertOpts{
				Queue:       QueueName,
				MaxAttempts: 4,
				UniqueOpts: river.UniqueOpts{
					ByArgs:   true,
					ByPeriod: 12 * time.Hour,
				},
			}
		},
		&river.PeriodicJobOpts{
			ID:         "mplus-leaderboard-twelve-hour",
			RunOnStart: true,
		},
	)
}

// River defaults to one minute. These crawls routinely take several minutes.
func (*MythicPlusRunsWorker) Timeout(*river.Job[MythicPlusRunsRefreshArgs]) time.Duration {
	return 26 * time.Minute
}
func (*PayloadTierWorker) Timeout(*river.Job[PayloadTierRefreshArgs]) time.Duration {
	return 26 * time.Minute
}
func (*WowGGWorker) Timeout(*river.Job[WowGGRefreshArgs]) time.Duration { return 26 * time.Minute }
