package adminpanel

import (
	"context"
	"encoding/json"
	"log/slog"
	"net/http"
	"strconv"
	"time"

	"github.com/riverqueue/river"
	"github.com/riverqueue/river/rivertype"
)

type DatasetQueue interface {
	Insert(context.Context, river.JobArgs, *river.InsertOpts) (*rivertype.JobInsertResult, error)
}

type manualRefresh func(slug, date string) (job river.JobArgs, queue, scope string)

func (h *Handler) WithDatasetQueue(q DatasetQueue, resolve manualRefresh) *Handler {
	h.jobs, h.resolveRefresh = q, resolve
	return h
}

func (h *Handler) scheduleDataset(w http.ResponseWriter, r *http.Request) {
	user, ok := h.authorize(w, r)
	if !ok {
		return
	}
	if user.Role != "admin" || r.Header.Get("Origin") == "" || !sameOrigin(r) || r.Header.Get("X-Console-Action") != "schedule" {
		writeError(w, 403, "forbidden", "Invalid admin request")
		return
	}
	slug := r.PathValue("slug")
	delay, err := strconv.Atoi(r.URL.Query().Get("hours"))
	if err != nil || (delay != 0 && delay != 1 && delay != 6) {
		writeError(w, 400, "bad_delay", "Invalid delay")
		return
	}
	at := time.Now().UTC().Add(time.Duration(delay) * time.Hour)
	if h.resolveRefresh == nil {
		writeError(w, 400, "unavailable", "Manual refresh unavailable")
		return
	}
	job, queue, scope := h.resolveRefresh(slug, at.Format(time.DateOnly))
	if job == nil || h.jobs == nil {
		writeError(w, 400, "unavailable", "Manual refresh unavailable")
		return
	}
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()
	key := "api-console:refresh:" + scope
	acquired, err := h.redis.SetNX(ctx, key, user.ID.String(), time.Duration(delay)*time.Hour+15*time.Minute).Result()
	if err != nil {
		writeError(w, 503, "unavailable", "Scheduler unavailable")
		return
	}
	if !acquired {
		writeError(w, 409, "queued", "Already scheduled or recently requested")
		return
	}
	result, err := h.jobs.Insert(ctx, job, &river.InsertOpts{Queue: queue, MaxAttempts: 1, ScheduledAt: at})
	if err != nil {
		h.redis.Del(ctx, key)
		writeError(w, 503, "unavailable", "Queue unavailable")
		return
	}
	slog.Info("admin scheduled dataset", "user", user.ID, "dataset", slug, "job", result.Job.ID, "at", at)
	writeJSON(w, 202, map[string]any{"job": result.Job.ID, "scheduled": at})
}

// Only expose normalized rows, never raw provider responses or request metadata.
func (h *Handler) datasetRecords(w http.ResponseWriter, r *http.Request) {
	if _, ok := h.authorize(w, r); !ok {
		return
	}
	page, err := strconv.Atoi(r.URL.Query().Get("page"))
	if err != nil || page < 1 || page > 10000 {
		writeError(w, 400, "invalid_page", "Invalid page")
		return
	}
	ctx, cancel := context.WithTimeout(r.Context(), 10*time.Second)
	defer cancel()
	var raw json.RawMessage
	err = h.postgres.QueryRow(ctx, `
 WITH snapshot AS MATERIALIZED (
 SELECT payload FROM datasets d JOIN dataset_snapshots s ON s.id=d.current_snapshot_id WHERE d.slug=$1
 ), entries AS (
 SELECT row FROM snapshot CROSS JOIN LATERAL jsonb_path_query(payload, '$.characters[*]') row
 UNION ALL SELECT row FROM snapshot CROSS JOIN LATERAL jsonb_path_query(payload, '$.runs[*]') row
 UNION ALL SELECT row FROM snapshot CROSS JOIN LATERAL jsonb_path_query(payload, '$.seasons[*].weeks[*].specs[*]') row
 UNION ALL SELECT row FROM snapshot CROSS JOIN LATERAL jsonb_path_query(payload, '$.tables[*].entries[*]') row
 UNION ALL SELECT row FROM snapshot CROSS JOIN LATERAL jsonb_path_query(payload, '$.pages[*].records[*]') row
 UNION ALL SELECT row FROM snapshot CROSS JOIN LATERAL jsonb_path_query(payload, '$.lists[*].entries[*]') row
 )
 SELECT coalesce(jsonb_agg(item),'[]'::jsonb) FROM (SELECT row AS item FROM entries LIMIT 26 OFFSET $2) page`, r.PathValue("slug"), (page-1)*25).Scan(&raw)
	if err != nil {
		writeError(w, 503, "records_unavailable", "Records unavailable")
		return
	}
	writeJSON(w, 200, map[string]any{"rows": raw})
}

func (h *Handler) siteTraffic(w http.ResponseWriter, r *http.Request) {
	if _, ok := h.authorize(w, r); !ok {
		return
	}
	ctx, cancel := context.WithTimeout(r.Context(), 2*time.Second)
	defer cancel()
	raw, err := h.redis.Get(ctx, "api-console:traffic:wowarcana:24h").Bytes()
	var data struct {
		Events    uint64 `json:"events"`
		Visitors  uint64 `json:"visitors"`
		Pageviews uint64 `json:"pageviews"`
		Checked   int64  `json:"checked"`
	}
	if err != nil || json.Unmarshal(raw, &data) != nil || data.Checked < time.Now().Add(-20*time.Minute).Unix() {
		writeError(w, 503, "unavailable", "Site traffic unavailable")
		return
	}
	writeJSON(w, 200, data)
}
