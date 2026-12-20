package adminpanel

import (
	"context"
	"encoding/json"
	"errors"
	"log/slog"
	"net/http"
	"net/url"
	"regexp"
	"strconv"
	"strings"
	"sync"
	"time"

	"github.com/ClickHouse/clickhouse-go/v2/lib/driver"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/redis/go-redis/v9"
	"golang.org/x/sync/singleflight"

	"github.com/Gildra-Foundation/Gildra/backend/internal/analytics"
	"github.com/Gildra-Foundation/Gildra/backend/internal/api"
	"github.com/Gildra-Foundation/Gildra/backend/internal/auth"
	"github.com/Gildra-Foundation/Gildra/backend/internal/catalogquality"
	"github.com/Gildra-Foundation/Gildra/backend/internal/httpjson"
)

const (
	sessionCookie     = "gildra_admin_session"
	readinessCacheTTL = 5 * time.Minute
)

type Handler struct {
	jobs           DatasetQueue
	resolveRefresh manualRefresh
	auth           *auth.Service
	analytics      *analytics.Service
	postgres       *pgxpool.Pool
	clickhouse     driver.Conn
	redis          *redis.Client
	recoveryPolicy string

	// refresh collapses concurrent cache misses of the expensive readiness
	// and health scans into one run per key.
	refresh singleflight.Group

	readinessMu       sync.Mutex
	readinessCached   catalogquality.ReadinessReport
	readinessCachedAt time.Time

	healthMu       sync.Mutex
	healthCached   catalogHealth
	healthCachedAt time.Time
}

type statusItem struct {
	Name      string `json:"name"`
	Status    string `json:"status"`
	LatencyMS int64  `json:"latencyMs"`
}

type datasetSummary struct {
	ID               string     `json:"id"`
	Slug             string     `json:"slug"`
	Name             string     `json:"name"`
	SourceName       string     `json:"sourceName"`
	LastAttemptAt    *time.Time `json:"lastAttemptAt"`
	LastSuccessAt    *time.Time `json:"lastSuccessAt"`
	LastErrorCode    string     `json:"lastErrorCode"`
	LastErrorSummary string     `json:"lastErrorSummary"`
	PageCount        int        `json:"pageCount"`
	RecordCount      int        `json:"recordCount"`
	UniqueSpecCount  int        `json:"uniqueSpecCount"`
	SourceFetchedAt  *time.Time `json:"sourceFetchedAt"`
}

type catalogHealth struct {
	EntityCount        int64                 `json:"entityCount"`
	LocalizedCount     int64                 `json:"localizedCount"`
	DescribedCount     int64                 `json:"describedCount"`
	TooltipCount       int64                 `json:"tooltipCount"`
	IconCount          int64                 `json:"iconCount"`
	RelationshipCount  int64                 `json:"relationshipCount"`
	ActiveBuildVersion string                `json:"activeBuildVersion"`
	ReadModelStatus    string                `json:"readModelStatus"`
	Generation         int64                 `json:"generation"`
	RefreshedAt        *time.Time            `json:"refreshedAt"`
	LastPipelineRunID  *int64                `json:"lastPipelineRunId"`
	PipelineStatus     string                `json:"pipelineStatus"`
	PipelineStage      string                `json:"pipelineStage"`
	PublicationReady   *bool                 `json:"publicationReady"`
	PipelineStartedAt  *time.Time            `json:"pipelineStartedAt"`
	PipelineFinishedAt *time.Time            `json:"pipelineFinishedAt"`
	Imports            []catalogImportStatus `json:"imports"`
	// Warnings lists sections that were skipped because a bounded query hit
	// its time budget (for example live source-record counts during an
	// import).  The rest of the snapshot stays valid.
	Warnings []string `json:"warnings,omitempty"`
}

type catalogImportStatus struct {
	ID                string     `json:"id"`
	Source            string     `json:"source"`
	BuildVersion      string     `json:"buildVersion"`
	Status            string     `json:"status"`
	EntityTypes       []string   `json:"entityTypes"`
	Locales           []string   `json:"locales"`
	RecordsSeen       int64      `json:"recordsSeen"`
	RecordsWritten    int64      `json:"recordsWritten"`
	LiveSourceRecords int64      `json:"liveSourceRecords"`
	StartedAt         time.Time  `json:"startedAt"`
	FinishedAt        *time.Time `json:"finishedAt"`
	LastActivityAt    *time.Time `json:"lastActivityAt"`
	ErrorSummary      string     `json:"errorSummary"`
	FailureCode       string     `json:"failureCode"`
	FailureRetryable  bool       `json:"failureRetryable"`
	RetryAfter        *time.Time `json:"retryAfter"`
	FailureQueueState string     `json:"failureQueueState"`
	ResolutionCode    string     `json:"resolutionCode"`
	ResolutionSummary string     `json:"resolutionSummary"`
}

type datasetListItem struct {
	ID                     string     `json:"id"`
	Slug                   string     `json:"slug"`
	Name                   string     `json:"name"`
	SourceName             string     `json:"sourceName"`
	RefreshIntervalSeconds int64      `json:"refreshIntervalSeconds"`
	LastAttemptAt          *time.Time `json:"lastAttemptAt"`
	LastSuccessAt          *time.Time `json:"lastSuccessAt"`
	FreshUntil             *time.Time `json:"freshUntil"`
	Freshness              string     `json:"freshness"`
	LastErrorCode          string     `json:"lastErrorCode"`
	LastErrorSummary       string     `json:"lastErrorSummary"`
	PageCount              int        `json:"pageCount"`
	RecordCount            int        `json:"recordCount"`
	UniqueSpecCount        int        `json:"uniqueSpecCount"`
}

type datasetRun struct {
	ID              string     `json:"id"`
	Trigger         string     `json:"trigger"`
	Status          string     `json:"status"`
	ScheduledFor    time.Time  `json:"scheduledFor"`
	StartedAt       *time.Time `json:"startedAt"`
	FinishedAt      *time.Time `json:"finishedAt"`
	PageCount       int        `json:"pageCount"`
	RecordCount     int        `json:"recordCount"`
	UniqueSpecCount int        `json:"uniqueSpecCount"`
	ErrorSummary    string     `json:"errorSummary"`
}

type tierlistEntry struct {
	Activity   string `json:"activity"`
	Role       string `json:"role"`
	Tier       string `json:"tier"`
	RankInTier int    `json:"rankInTier"`
	ClassName  string `json:"className"`
	ClassSlug  string `json:"classSlug"`
	SpecName   string `json:"specName"`
	SpecSlug   string `json:"specSlug"`
	BadgeSlug  string `json:"badgeSlug"`
	GuideTitle string `json:"guideTitle"`
	GuideURL   string `json:"guideUrl"`
	SourceURL  string `json:"sourceUrl"`
}

type archonTierAssignment struct {
	Tier string `json:"tier"`
	Rank int    `json:"rank"`
}

type archonTierlistEntry struct {
	Activity        string                          `json:"activity"`
	Difficulty      string                          `json:"difficulty"`
	Role            string                          `json:"role"`
	Rank            int                             `json:"rank"`
	Tier            string                          `json:"tier"`
	TierAssignments map[string]archonTierAssignment `json:"tierAssignments"`
	SpecID          *int64                          `json:"specId"`
	ClassName       string                          `json:"className"`
	ClassSlug       string                          `json:"classSlug"`
	SpecName        string                          `json:"specName"`
	SpecSlug        string                          `json:"specSlug"`
	IconSlug        string                          `json:"iconSlug"`
	BuildURL        string                          `json:"buildUrl"`
	SourceURL       string                          `json:"sourceUrl"`
	Score           *float64                        `json:"score"`
	DPS             *float64                        `json:"dps"`
	HPS             *float64                        `json:"hps"`
	Survivability   *float64                        `json:"survivability"`
	Popularity      *float64                        `json:"popularity"`
	Parses          int64                           `json:"parses"`
	MaxKey          *int                            `json:"maxKey"`
	SourceUpdatedAt time.Time                       `json:"sourceUpdatedAt"`
}

type wowGGTierlistContext struct {
	ContextKey      string    `json:"contextKey"`
	Mode            string    `json:"mode"`
	Role            string    `json:"role"`
	AddonID         string    `json:"addonId"`
	AddonKey        string    `json:"addonKey"`
	AddonName       string    `json:"addonName"`
	SelectionType   string    `json:"selectionType"`
	SelectionID     string    `json:"selectionId"`
	SelectionName   string    `json:"selectionName"`
	KeyType         string    `json:"keyType"`
	RaidDifficulty  string    `json:"raidDifficulty"`
	PVPBracket      string    `json:"pvpBracket"`
	PVPRegion       string    `json:"pvpRegion"`
	SourceWeek      string    `json:"sourceWeek"`
	SourceURL       string    `json:"sourceUrl"`
	SourceUpdatedAt time.Time `json:"sourceUpdatedAt"`
	RecordCount     int       `json:"recordCount"`
}

type wowGGTierlistEntry struct {
	ContextKey       string                          `json:"contextKey"`
	EntityType       string                          `json:"entityType"`
	EntityID         string                          `json:"entityId"`
	EntityName       string                          `json:"entityName"`
	EntitySlug       string                          `json:"entitySlug"`
	Rank             int                             `json:"rank"`
	Tier             string                          `json:"tier"`
	TierAssignments  map[string]archonTierAssignment `json:"tierAssignments"`
	ClassName        *string                         `json:"className"`
	ClassSlug        *string                         `json:"classSlug"`
	SpecName         *string                         `json:"specName"`
	SpecSlug         *string                         `json:"specSlug"`
	Role             string                          `json:"role"`
	GuideURL         string                          `json:"guideUrl"`
	SourceURL        string                          `json:"sourceUrl"`
	MetaScore        *float64                        `json:"metaScore"`
	AverageDPS       *float64                        `json:"averageDps"`
	AverageHPS       *float64                        `json:"averageHps"`
	TopValue         *float64                        `json:"topValue"`
	Popularity       *float64                        `json:"popularity"`
	PVPPlayers       *int                            `json:"pvpPlayers"`
	PVPAverageRating *float64                        `json:"pvpAverageRating"`
	PVPMaxRating     *float64                        `json:"pvpMaxRating"`
	PVPMinRating     *float64                        `json:"pvpMinRating"`
	MaxKey           *int                            `json:"maxKey"`
	DiffRank         *int                            `json:"diffRank"`
	MetricValues     map[string]any                  `json:"metricValues"`
}

type wowGGWeek struct {
	Week            string    `json:"week"`
	SnapshotID      string    `json:"snapshotId"`
	SourceFetchedAt time.Time `json:"sourceFetchedAt"`
}

type icyVeinsTierlistPage struct {
	ContextKey      string    `json:"contextKey"`
	Activity        string    `json:"activity"`
	Role            string    `json:"role"`
	Title           string    `json:"title"`
	AuthorName      string    `json:"authorName"`
	SourceURL       string    `json:"sourceUrl"`
	SourceUpdatedAt time.Time `json:"sourceUpdatedAt"`
	RecordCount     int       `json:"recordCount"`
}

type icyVeinsTierlistEntry struct {
	ContextKey      string    `json:"contextKey"`
	Activity        string    `json:"activity"`
	Role            string    `json:"role"`
	Tier            string    `json:"tier"`
	RankInTier      int       `json:"rankInTier"`
	ClassName       string    `json:"className"`
	ClassSlug       string    `json:"classSlug"`
	SpecName        string    `json:"specName"`
	SpecSlug        string    `json:"specSlug"`
	IconURL         string    `json:"iconUrl"`
	GuideURL        string    `json:"guideUrl"`
	SourceURL       string    `json:"sourceUrl"`
	ChangeDirection string    `json:"changeDirection"`
	SourceUpdatedAt time.Time `json:"sourceUpdatedAt"`
}

var sourceWeekPattern = regexp.MustCompile(`^\d{4}-W\d{2}$`)

func New(authService *auth.Service, analyticsService *analytics.Service, postgres *pgxpool.Pool, clickhouse driver.Conn, redisClient *redis.Client, recoveryPolicy string) *Handler {
	return &Handler{auth: authService, analytics: analyticsService, postgres: postgres, clickhouse: clickhouse, redis: redisClient, recoveryPolicy: recoveryPolicy}
}

func (h *Handler) Register(mux *http.ServeMux) {
	mux.HandleFunc("POST /v1/auth/login", h.login)
	mux.HandleFunc("POST /v1/auth/logout", h.logout)
	mux.HandleFunc("GET /v1/auth/me", h.me)
	mux.HandleFunc("GET /v1/admin/dashboard", h.dashboard)
	mux.HandleFunc("GET /v1/admin/system", h.system)
	mux.HandleFunc("GET /v1/admin/catalog-health", h.catalogHealthAPI)
	mux.HandleFunc("GET /v1/admin/catalog-readiness", h.catalogReadiness)
	mux.HandleFunc("GET /v1/admin/analytics-overview", h.analyticsOverview)
	mux.HandleFunc("GET /v1/admin/site-traffic", h.siteTraffic)
	mux.HandleFunc("GET /v1/admin/endpoints", h.endpoints)
	mux.HandleFunc("GET /v1/admin/datasets", h.datasets)
	mux.HandleFunc("GET /v1/admin/datasets/{slug}", h.datasetDetail)
	mux.HandleFunc("GET /v1/admin/datasets/{slug}/freshness", h.datasetFreshnessAPI)
	mux.HandleFunc("GET /v1/admin/datasets/{slug}/runs", h.datasetRunsAPI)
	mux.HandleFunc("GET /v1/admin/datasets/{slug}/records", h.datasetRecords)
	mux.HandleFunc("POST /v1/admin/datasets/{slug}/schedule", h.scheduleDataset)
	mux.HandleFunc("GET /v1/admin/tierlist-wowhead", h.tierlist)
	mux.HandleFunc("GET /v1/admin/tierlist-archon", h.archonTierlist)
	mux.HandleFunc("GET /v1/admin/tierlist-wowgg", h.wowGGTierlist)
	mux.HandleFunc("GET /v1/admin/tierlist-icyveins", h.icyVeinsTierlist)
	mux.HandleFunc("GET /v1/admin/midnight-review", h.midnightReview)
	mux.HandleFunc("POST /v1/admin/midnight-review/{entityType}/{externalID}", h.updateMidnightReview)
}

func (h *Handler) catalogReadiness(w http.ResponseWriter, r *http.Request) {
	if _, ok := h.authorize(w, r); !ok {
		return
	}
	report, err := h.cachedCatalogReadiness(r.Context())
	if err != nil {
		slog.Error("evaluate catalog readiness", "error", err)
		writeError(w, http.StatusInternalServerError, "catalog_readiness_unavailable", "Не удалось проверить готовность каталога")
		return
	}
	writeJSON(w, http.StatusOK, report)
}

type midnightReviewEntry struct {
	EntityType        string          `json:"entityType"`
	ExternalID        int64           `json:"externalId"`
	NameEN            string          `json:"nameEn"`
	NameRU            string          `json:"nameRu"`
	Decision          string          `json:"decision"`
	Reason            string          `json:"reason"`
	Evidence          json.RawMessage `json:"evidence"`
	SourceProvenance  map[string]any  `json:"sourceProvenance"`
	AuditHistoryCount int64           `json:"auditHistoryCount"`
}

// midnightReview returns only the active build's explicit review queue. The
// build and expansion joins are deliberate: historical decisions must not be
// mixed into an operator's current release review.
func (h *Handler) midnightReview(w http.ResponseWriter, r *http.Request) {
	if _, ok := h.authorize(w, r); !ok {
		return
	}
	if !sameOrigin(r) {
		writeError(w, http.StatusForbidden, "same_origin_required", "Запрос должен быть выполнен с того же источника")
		return
	}
	rows, err := h.postgres.Query(r.Context(), `
		WITH active_build AS (
			SELECT build.id, build.version, build.build_number
			FROM game_builds build JOIN game_products product ON product.id=build.product_id
			WHERE product.slug='wow' AND build.is_active
			ORDER BY build.build_number DESC LIMIT 1
		)
		SELECT build.version, build.build_number, usability.entity_type, usability.external_id,
			COALESCE(en.name,''), COALESCE(ru.name, en.name, ''), usability.decision,
			usability.reason_code, usability.evidence,
			COALESCE(artifact.source,''), COALESCE(artifact.artifact_key,''),
			COALESCE(artifact.source_url,''), artifact.fetched_at,
			(SELECT count(*) FROM catalog_entity_usability_audit audit
			 WHERE audit.product_id=usability.product_id AND audit.build_id=usability.build_id
			   AND audit.entity_type=usability.entity_type AND audit.external_id=usability.external_id)
		FROM active_build build
		JOIN catalog_entity_expansions cohort ON cohort.build_id=build.id
		JOIN catalog_expansions expansion ON expansion.id=cohort.expansion_id AND expansion.expansion_key='midnight'
		JOIN catalog_entity_usability usability ON usability.product_id=cohort.product_id
			AND usability.build_id=cohort.build_id AND usability.entity_type=cohort.entity_type
			AND usability.external_id=cohort.external_id
		LEFT JOIN game_entities entity ON entity.product_id=usability.product_id
			AND entity.entity_type=usability.entity_type AND entity.external_id=usability.external_id
		LEFT JOIN game_entity_versions version ON version.entity_id=entity.id AND version.build_id=build.id
		LEFT JOIN game_entity_localizations en ON en.version_id=version.id AND en.locale='en_US'
		LEFT JOIN game_entity_localizations ru ON ru.version_id=version.id AND ru.locale='ru_RU'
		LEFT JOIN catalog_source_artifacts artifact ON artifact.id=usability.source_artifact_id
		WHERE usability.decision IN ('review','excluded')
		ORDER BY usability.entity_type, usability.external_id`)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "midnight_review_unavailable", "Не удалось загрузить очередь проверки Midnight")
		return
	}
	defer rows.Close()
	entries := make([]midnightReviewEntry, 0)
	var buildVersion string
	var buildNumber int
	for rows.Next() {
		var entry midnightReviewEntry
		var evidence []byte
		var source, artifactKey, sourceURL string
		var fetchedAt *time.Time
		if err := rows.Scan(&buildVersion, &buildNumber, &entry.EntityType, &entry.ExternalID,
			&entry.NameEN, &entry.NameRU, &entry.Decision, &entry.Reason, &evidence,
			&source, &artifactKey, &sourceURL, &fetchedAt, &entry.AuditHistoryCount); err != nil {
			writeError(w, http.StatusInternalServerError, "midnight_review_unavailable", "Не удалось прочитать очередь проверки Midnight")
			return
		}
		entry.Evidence = json.RawMessage(evidence)
		entry.SourceProvenance = map[string]any{"source": source, "artifactKey": artifactKey, "sourceUrl": sourceURL}
		if fetchedAt != nil {
			entry.SourceProvenance["fetchedAt"] = fetchedAt
		}
		entries = append(entries, entry)
	}
	if err := rows.Err(); err != nil {
		writeError(w, http.StatusInternalServerError, "midnight_review_unavailable", "Не удалось прочитать очередь проверки Midnight")
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"build": map[string]any{"version": buildVersion, "buildNumber": buildNumber}, "data": entries, "count": len(entries)})
}

type midnightReviewUpdate struct {
	Decision string         `json:"decision"`
	Reason   string         `json:"reason"`
	Evidence map[string]any `json:"evidence"`
}

func (h *Handler) updateMidnightReview(w http.ResponseWriter, r *http.Request) {
	user, ok := h.authorize(w, r)
	if !ok {
		return
	}
	if !sameOrigin(r) {
		writeError(w, http.StatusForbidden, "same_origin_required", "Запрос должен быть выполнен с того же источника")
		return
	}
	entityType := r.PathValue("entityType")
	if !regexp.MustCompile(`^[a-z][a-z0-9_]{1,63}$`).MatchString(entityType) {
		writeError(w, http.StatusBadRequest, "invalid_entity_type", "Некорректный тип сущности")
		return
	}
	externalID, err := strconv.ParseInt(r.PathValue("externalID"), 10, 64)
	if err != nil || externalID <= 0 {
		writeError(w, http.StatusBadRequest, "invalid_external_id", "Некорректный внешний идентификатор")
		return
	}
	var input midnightReviewUpdate
	decoder := json.NewDecoder(http.MaxBytesReader(w, r.Body, 64<<10))
	if err := decoder.Decode(&input); err != nil || input.Evidence == nil {
		writeError(w, http.StatusBadRequest, "invalid_review_payload", "Требуются decision, reason и evidence")
		return
	}
	if input.Decision != "eligible" && input.Decision != "review" && input.Decision != "excluded" {
		writeError(w, http.StatusBadRequest, "invalid_decision", "Недопустимое решение")
		return
	}
	if !regexp.MustCompile(`^[a-z][a-z0-9_]{1,63}$`).MatchString(input.Reason) {
		writeError(w, http.StatusBadRequest, "invalid_reason", "Причина должна быть в формате reason_code")
		return
	}
	evidence, err := json.Marshal(input.Evidence)
	if err != nil {
		writeError(w, http.StatusBadRequest, "invalid_evidence", "Доказательство должно быть JSON-объектом")
		return
	}
	tx, err := h.postgres.Begin(r.Context())
	if err != nil {
		writeError(w, http.StatusInternalServerError, "midnight_review_unavailable", "Не удалось начать обновление очереди")
		return
	}
	defer func() { _ = tx.Rollback(r.Context()) }()
	var productID int16
	var buildID int64
	err = tx.QueryRow(r.Context(), `
		SELECT product.id, build.id FROM game_products product JOIN game_builds build ON build.product_id=product.id
		WHERE product.slug='wow' AND build.is_active ORDER BY build.build_number DESC LIMIT 1`).Scan(&productID, &buildID)
	if err != nil {
		writeError(w, http.StatusNotFound, "active_build_not_found", "Активная сборка WoW не найдена")
		return
	}
	var exists bool
	err = tx.QueryRow(r.Context(), `SELECT EXISTS(
		SELECT 1 FROM catalog_entity_expansions cohort JOIN catalog_expansions expansion ON expansion.id=cohort.expansion_id
		WHERE cohort.product_id=$1 AND cohort.build_id=$2 AND cohort.entity_type=$3 AND cohort.external_id=$4
		  AND expansion.expansion_key='midnight')`, productID, buildID, entityType, externalID).Scan(&exists)
	if err != nil || !exists {
		writeError(w, http.StatusNotFound, "midnight_entity_not_found", "Сущность не найдена в активной когорте Midnight")
		return
	}
	_, err = tx.Exec(r.Context(), `INSERT INTO catalog_entity_usability_overrides
		(product_id,build_id,entity_type,external_id,decision,reason_code,reviewer,evidence,is_active,updated_at)
		VALUES($1,$2,$3,$4,$5,$6,$7,$8,true,now())
		ON CONFLICT(product_id,build_id,entity_type,external_id) DO UPDATE SET decision=EXCLUDED.decision,
		 reason_code=EXCLUDED.reason_code,reviewer=EXCLUDED.reviewer,evidence=EXCLUDED.evidence,is_active=true,updated_at=now()`,
		productID, buildID, entityType, externalID, input.Decision, input.Reason, strings.ToLower(strings.TrimSpace(user.Email)), evidence)
	if err == nil {
		_, err = tx.Exec(r.Context(), `SELECT catalog_apply_midnight_usability_overrides($1)`, buildID)
	}
	if err == nil {
		_, err = tx.Exec(r.Context(), `SELECT refresh_catalog_public_summary_stats($1)`, productID)
	}
	if err == nil {
		_, err = tx.Exec(r.Context(), `SELECT refresh_catalog_library_datasets($1)`, productID)
	}
	if err != nil {
		writeError(w, http.StatusInternalServerError, "midnight_review_update_failed", "Не удалось применить решение")
		return
	}
	if err := tx.Commit(r.Context()); err != nil {
		writeError(w, http.StatusInternalServerError, "midnight_review_update_failed", "Не удалось сохранить решение")
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"entityType": entityType, "externalId": externalID, "decision": input.Decision, "reason": input.Reason, "reviewer": user.Email})
}

func (h *Handler) cachedCatalogReadiness(ctx context.Context) (catalogquality.ReadinessReport, error) {
	h.readinessMu.Lock()
	if !h.readinessCachedAt.IsZero() && time.Since(h.readinessCachedAt) < readinessCacheTTL {
		report := h.readinessCached
		h.readinessMu.Unlock()
		return report, nil
	}
	h.readinessMu.Unlock()

	// The readiness audit scans the published projection and can take minutes
	// on the production-sized catalog.  Run it outside the cache mutex so an
	// explicit audit request cannot block dashboard snapshots or other readers.
	return shared(ctx, &h.refresh, "readiness", func() (catalogquality.ReadinessReport, error) {
		report, err := catalogquality.EvaluateReadinessWithRecoveryPolicy(ctx, h.postgres, "wow", "", h.recoveryPolicy)
		if err != nil {
			return catalogquality.ReadinessReport{}, err
		}
		h.readinessMu.Lock()
		h.readinessCached = report
		h.readinessCachedAt = time.Now()
		h.readinessMu.Unlock()
		return report, nil
	})
}

// shared runs load once for all concurrent callers of key. The first caller's
// context bounds the run; every caller still stops waiting at its own
// deadline.
func shared[T any](ctx context.Context, group *singleflight.Group, key string, load func() (T, error)) (T, error) {
	result := group.DoChan(key, func() (any, error) { return load() })
	select {
	case <-ctx.Done():
		var zero T
		return zero, ctx.Err()
	case outcome := <-result:
		if outcome.Err != nil {
			var zero T
			return zero, outcome.Err
		}
		return outcome.Val.(T), nil
	}
}

// dashboardReadiness returns the last completed audit without starting a new
// production-sized scan.  The dashboard is a fast health overview; the full
// audit is intentionally exposed through /v1/admin/catalog-readiness.
func (h *Handler) dashboardReadiness() catalogquality.ReadinessReport {
	h.readinessMu.Lock()
	report := h.readinessCached
	cachedAt := h.readinessCachedAt
	h.readinessMu.Unlock()
	if !cachedAt.IsZero() {
		return report
	}
	return pendingReadiness()
}

func (h *Handler) datasetRunsAPI(w http.ResponseWriter, r *http.Request) {
	if _, ok := h.authorize(w, r); !ok {
		return
	}
	slug := r.PathValue("slug")
	ctx, cancel := context.WithTimeout(r.Context(), datasetQueryTimeout)
	defer cancel()
	var exists bool
	if err := h.postgres.QueryRow(ctx, "SELECT EXISTS(SELECT 1 FROM datasets WHERE slug = $1)", slug).Scan(&exists); err != nil {
		writeError(w, http.StatusInternalServerError, "dataset_unavailable", "Не удалось проверить датасет")
		return
	}
	if !exists {
		writeError(w, http.StatusNotFound, "dataset_not_found", "Датасет не найден")
		return
	}
	runs, err := h.datasetRuns(ctx, slug)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "dataset_unavailable", "Не удалось загрузить историю обновлений")
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"data": runs, "count": len(runs)})
}

func (h *Handler) icyVeinsTierlist(w http.ResponseWriter, r *http.Request) {
	if _, ok := h.authorize(w, r); !ok {
		return
	}
	activity := r.URL.Query().Get("activity")
	role := r.URL.Query().Get("role")
	if activity != "" && activity != "raid" && activity != "mythic_plus" && activity != "pvp" {
		writeError(w, http.StatusBadRequest, "invalid_activity", "Неизвестный тип активности")
		return
	}
	if role != "" && role != "dps" && role != "healer" && role != "tank" {
		writeError(w, http.StatusBadRequest, "invalid_role", "Неизвестная роль")
		return
	}
	var snapshotID string
	if err := h.postgres.QueryRow(r.Context(), `
		SELECT current_snapshot_id::text FROM datasets WHERE slug = 'tierlist-icyveins'`).Scan(&snapshotID); err != nil {
		writeError(w, http.StatusNotFound, "dataset_not_ready", "У датасета ещё нет успешного снимка")
		return
	}
	pageRows, err := h.postgres.Query(r.Context(), `
		SELECT context_key, activity, role, title, author_name, source_url, source_updated_at, record_count
		FROM icyveins_tierlist_pages WHERE snapshot_id = $1
		ORDER BY CASE activity WHEN 'mythic_plus' THEN 0 WHEN 'raid' THEN 1 ELSE 2 END, role`, snapshotID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "dataset_unavailable", "Не удалось загрузить страницы Icy Veins")
		return
	}
	pages := make([]icyVeinsTierlistPage, 0, 8)
	for pageRows.Next() {
		var page icyVeinsTierlistPage
		if err := pageRows.Scan(&page.ContextKey, &page.Activity, &page.Role, &page.Title, &page.AuthorName,
			&page.SourceURL, &page.SourceUpdatedAt, &page.RecordCount); err != nil {
			pageRows.Close()
			writeError(w, http.StatusInternalServerError, "dataset_unavailable", "Не удалось прочитать страницы Icy Veins")
			return
		}
		pages = append(pages, page)
	}
	if err := pageRows.Err(); err != nil {
		pageRows.Close()
		writeError(w, http.StatusInternalServerError, "dataset_unavailable", "Не удалось загрузить страницы Icy Veins")
		return
	}
	pageRows.Close()

	rows, err := h.postgres.Query(r.Context(), `
		SELECT context_key, activity, role, tier, rank_in_tier, class_name, class_slug,
		       spec_name, spec_slug, icon_url, guide_url, source_url, change_direction,
		       source_updated_at
		FROM icyveins_tierlist_entries
		WHERE snapshot_id = $1 AND ($2 = '' OR activity = $2) AND ($3 = '' OR role = $3)
		ORDER BY CASE activity WHEN 'mythic_plus' THEN 0 WHEN 'raid' THEN 1 ELSE 2 END, role,
		         CASE left(tier, 1) WHEN 'S' THEN 0 WHEN 'A' THEN 1 WHEN 'B' THEN 2 WHEN 'C' THEN 3 ELSE 4 END,
		         rank_in_tier, class_name, spec_name`, snapshotID, activity, role)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "dataset_unavailable", "Не удалось загрузить Tierlist — Icy Veins")
		return
	}
	defer rows.Close()
	entries := make([]icyVeinsTierlistEntry, 0, 120)
	for rows.Next() {
		var entry icyVeinsTierlistEntry
		if err := rows.Scan(&entry.ContextKey, &entry.Activity, &entry.Role, &entry.Tier, &entry.RankInTier,
			&entry.ClassName, &entry.ClassSlug, &entry.SpecName, &entry.SpecSlug, &entry.IconURL,
			&entry.GuideURL, &entry.SourceURL, &entry.ChangeDirection, &entry.SourceUpdatedAt); err != nil {
			writeError(w, http.StatusInternalServerError, "dataset_unavailable", "Не удалось прочитать Tierlist — Icy Veins")
			return
		}
		entries = append(entries, entry)
	}
	if err := rows.Err(); err != nil {
		writeError(w, http.StatusInternalServerError, "dataset_unavailable", "Не удалось загрузить Tierlist — Icy Veins")
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"snapshotId": snapshotID, "pages": pages, "data": entries, "count": len(entries)})
}

func (h *Handler) wowGGTierlist(w http.ResponseWriter, r *http.Request) {
	if _, ok := h.authorize(w, r); !ok {
		return
	}
	week := r.URL.Query().Get("week")
	if week != "" && !sourceWeekPattern.MatchString(week) {
		writeError(w, http.StatusBadRequest, "invalid_week", "Недопустимый формат недели")
		return
	}
	var snapshotID string
	if week == "" {
		err := h.postgres.QueryRow(r.Context(), `
			SELECT current_snapshot_id::text FROM datasets WHERE slug = 'tierlist-wowgg'`).Scan(&snapshotID)
		if err != nil {
			writeError(w, http.StatusNotFound, "dataset_not_ready", "У датасета ещё нет успешного снимка")
			return
		}
	} else {
		err := h.postgres.QueryRow(r.Context(), `
			SELECT s.id::text
			FROM dataset_snapshots s
			JOIN datasets d ON d.id = s.dataset_id
			WHERE d.slug = 'tierlist-wowgg'
			  AND EXISTS (
			      SELECT 1 FROM wowgg_tierlist_contexts c
			      WHERE c.snapshot_id = s.id AND c.source_week = $1
			  )
			ORDER BY s.source_fetched_at DESC LIMIT 1`, week).Scan(&snapshotID)
		if err != nil {
			writeError(w, http.StatusNotFound, "week_not_found", "Снимок за эту неделю не найден")
			return
		}
	}

	contextRows, err := h.postgres.Query(r.Context(), `
		SELECT context_key, mode, role, addon_id, addon_key, addon_name,
		       selection_type, selection_id, selection_name, key_type,
		       raid_difficulty, pvp_bracket, pvp_region, source_week,
		       source_url, source_updated_at, record_count
		FROM wowgg_tierlist_contexts
		WHERE snapshot_id = $1
		ORDER BY mode, role, addon_name, selection_type, selection_name`, snapshotID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "dataset_unavailable", "Не удалось загрузить фильтры wow.gg")
		return
	}
	contexts := make([]wowGGTierlistContext, 0, 500)
	for contextRows.Next() {
		var item wowGGTierlistContext
		if err := contextRows.Scan(
			&item.ContextKey, &item.Mode, &item.Role, &item.AddonID, &item.AddonKey,
			&item.AddonName, &item.SelectionType, &item.SelectionID, &item.SelectionName,
			&item.KeyType, &item.RaidDifficulty, &item.PVPBracket, &item.PVPRegion,
			&item.SourceWeek, &item.SourceURL, &item.SourceUpdatedAt, &item.RecordCount,
		); err != nil {
			contextRows.Close()
			writeError(w, http.StatusInternalServerError, "dataset_unavailable", "Не удалось прочитать фильтры wow.gg")
			return
		}
		contexts = append(contexts, item)
	}
	if err := contextRows.Err(); err != nil {
		contextRows.Close()
		writeError(w, http.StatusInternalServerError, "dataset_unavailable", "Не удалось загрузить фильтры wow.gg")
		return
	}
	contextRows.Close()

	entryRows, err := h.postgres.Query(r.Context(), `
		SELECT context_key, entity_type, entity_id, entity_name, entity_slug, rank, tier,
		       tier_assignments, class_name, class_slug, spec_name, spec_slug, role,
		       guide_url, source_url, meta_score::double precision,
		       average_dps::double precision, average_hps::double precision,
		       top_value::double precision, popularity::double precision, pvp_players,
		       pvp_average_rating::double precision, pvp_max_rating::double precision,
		       pvp_min_rating::double precision, max_key, diff_rank, metric_values
		FROM wowgg_tierlist_entries
		WHERE snapshot_id = $1
		ORDER BY context_key, rank`, snapshotID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "dataset_unavailable", "Не удалось загрузить Tierlist — wow.gg")
		return
	}
	defer entryRows.Close()
	entries := make([]wowGGTierlistEntry, 0, 5000)
	for entryRows.Next() {
		var item wowGGTierlistEntry
		var assignments, metrics []byte
		if err := entryRows.Scan(
			&item.ContextKey, &item.EntityType, &item.EntityID, &item.EntityName,
			&item.EntitySlug, &item.Rank, &item.Tier, &assignments, &item.ClassName,
			&item.ClassSlug, &item.SpecName, &item.SpecSlug, &item.Role, &item.GuideURL,
			&item.SourceURL, &item.MetaScore, &item.AverageDPS, &item.AverageHPS,
			&item.TopValue, &item.Popularity, &item.PVPPlayers, &item.PVPAverageRating,
			&item.PVPMaxRating, &item.PVPMinRating, &item.MaxKey, &item.DiffRank, &metrics,
		); err != nil {
			writeError(w, http.StatusInternalServerError, "dataset_unavailable", "Не удалось прочитать Tierlist — wow.gg")
			return
		}
		if err := json.Unmarshal(assignments, &item.TierAssignments); err != nil {
			writeError(w, http.StatusInternalServerError, "dataset_unavailable", "Повреждены данные тиров wow.gg")
			return
		}
		if err := json.Unmarshal(metrics, &item.MetricValues); err != nil {
			writeError(w, http.StatusInternalServerError, "dataset_unavailable", "Повреждены метрики wow.gg")
			return
		}
		entries = append(entries, item)
	}
	if err := entryRows.Err(); err != nil {
		writeError(w, http.StatusInternalServerError, "dataset_unavailable", "Не удалось загрузить Tierlist — wow.gg")
		return
	}

	weekRows, err := h.postgres.Query(r.Context(), `
		SELECT DISTINCT ON (c.source_week) c.source_week, s.id::text, s.source_fetched_at
		FROM wowgg_tierlist_contexts c
		JOIN dataset_snapshots s ON s.id = c.snapshot_id
		JOIN datasets d ON d.id = s.dataset_id
		WHERE d.slug = 'tierlist-wowgg'
		ORDER BY c.source_week DESC, s.source_fetched_at DESC`)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "dataset_unavailable", "Не удалось загрузить недели wow.gg")
		return
	}
	defer weekRows.Close()
	weeks := make([]wowGGWeek, 0, 16)
	for weekRows.Next() {
		var item wowGGWeek
		if err := weekRows.Scan(&item.Week, &item.SnapshotID, &item.SourceFetchedAt); err != nil {
			writeError(w, http.StatusInternalServerError, "dataset_unavailable", "Не удалось прочитать недели wow.gg")
			return
		}
		weeks = append(weeks, item)
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"snapshotId": snapshotID, "contexts": contexts, "data": entries,
		"weeks": weeks, "count": len(entries),
	})
}

func (h *Handler) datasets(w http.ResponseWriter, r *http.Request) {
	if _, ok := h.authorize(w, r); !ok {
		return
	}
	ctx, cancel := context.WithTimeout(r.Context(), datasetQueryTimeout)
	defer cancel()
	result, err := h.loadDatasets(ctx, "")
	if err != nil {
		slog.Error("load panel datasets", "error", err)
		writeError(w, http.StatusInternalServerError, "datasets_unavailable", "Не удалось загрузить список датасетов")
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"data": result, "count": len(result), "generatedAt": time.Now().UTC()})
}

func (h *Handler) login(w http.ResponseWriter, r *http.Request) {
	if !sameOrigin(r) {
		writeError(w, http.StatusForbidden, "invalid_origin", "Недопустимый источник запроса")
		return
	}
	var request struct {
		Email    string `json:"email"`
		Password string `json:"password"`
	}
	decoder := json.NewDecoder(http.MaxBytesReader(w, r.Body, 16<<10))
	decoder.DisallowUnknownFields()
	if err := decoder.Decode(&request); err != nil || request.Email == "" || request.Password == "" {
		writeError(w, http.StatusBadRequest, "invalid_request", "Введите email и пароль")
		return
	}
	user, token, expiresAt, err := h.auth.Login(r.Context(), request.Email, request.Password, r.UserAgent())
	if errors.Is(err, auth.ErrInvalidCredentials) {
		writeError(w, http.StatusUnauthorized, "invalid_credentials", "Неверный email или пароль")
		return
	}
	if err != nil {
		slog.Error("admin login failed", "error", err)
		writeError(w, http.StatusInternalServerError, "login_failed", "Не удалось выполнить вход")
		return
	}
	http.SetCookie(w, &http.Cookie{
		Name: sessionCookie, Value: token, Path: "/", Expires: expiresAt,
		MaxAge: int(time.Until(expiresAt).Seconds()), HttpOnly: true, Secure: true,
		SameSite: http.SameSiteStrictMode,
	})
	writeJSON(w, http.StatusOK, map[string]any{"user": user, "expiresAt": expiresAt})
}

func (h *Handler) logout(w http.ResponseWriter, r *http.Request) {
	if !sameOrigin(r) {
		writeError(w, http.StatusForbidden, "invalid_origin", "Недопустимый источник запроса")
		return
	}
	if cookie, err := r.Cookie(sessionCookie); err == nil {
		if err := h.auth.Logout(r.Context(), cookie.Value); err != nil {
			slog.Warn("revoke admin session", "error", err)
		}
	}
	http.SetCookie(w, &http.Cookie{Name: sessionCookie, Value: "", Path: "/", MaxAge: -1, HttpOnly: true, Secure: true, SameSite: http.SameSiteStrictMode})
	w.WriteHeader(http.StatusNoContent)
}

func (h *Handler) me(w http.ResponseWriter, r *http.Request) {
	user, ok := h.authorize(w, r)
	if !ok {
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"user": user})
}

// dashboard keeps the combined snapshot for older clients.  Every section is
// bounded: the console pages themselves use the dedicated endpoints and never
// wait for this route.
func (h *Handler) dashboard(w http.ResponseWriter, r *http.Request) {
	user, ok := h.authorize(w, r)
	if !ok {
		return
	}
	ctx, cancel := context.WithTimeout(r.Context(), dashboardTimeout)
	defer cancel()
	datasetCtx, datasetCancel := context.WithTimeout(ctx, datasetQueryTimeout)
	defer datasetCancel()
	dataset, err := h.datasetSummary(datasetCtx)
	if err != nil {
		slog.Error("load panel dataset summary", "error", err)
		writeError(w, http.StatusInternalServerError, "dashboard_unavailable", "Не удалось загрузить данные панели")
		return
	}
	runs, err := h.datasetRuns(datasetCtx, "tierlist-wowhead")
	if err != nil {
		slog.Error("load panel dataset runs", "error", err)
		writeError(w, http.StatusInternalServerError, "dashboard_unavailable", "Не удалось загрузить историю обновлений")
		return
	}
	analyticsCtx, analyticsCancel := context.WithTimeout(ctx, analyticsQueryTimeout)
	overview, err := h.analytics.Overview(analyticsCtx, 24)
	analyticsCancel()
	if err != nil {
		slog.Warn("load panel analytics", "error", err)
	}
	if overview.Series == nil {
		overview.Series = make([]api.AnalyticsPoint, 0)
	}
	catalogStatus, err := h.cachedCatalogHealth(ctx)
	if err != nil {
		slog.Warn("load catalog health", "error", err)
	}
	readiness := h.dashboardReadiness()
	writeJSON(w, http.StatusOK, map[string]any{
		"generatedAt": time.Now().UTC(), "user": user, "systems": h.systemStatuses(ctx),
		"dataset": dataset, "runs": runs, "analytics": overview, "catalog": catalogStatus,
		"catalogReadiness": readiness,
		"endpoints":        consoleEndpoints,
	})
}

func (h *Handler) catalogHealth(ctx context.Context) (catalogHealth, error) {
	var result catalogHealth
	err := h.postgres.QueryRow(ctx, `
		SELECT COALESCE(sum(stats.entity_count),0),COALESCE(sum(stats.localized_count),0),
			COALESCE(sum(stats.described_count),0),COALESCE(sum(stats.tooltip_count),0),
			COALESCE(sum(stats.icon_count),0),COALESCE(sum(stats.relationship_count),0),
			COALESCE(state.status,'stale'),COALESCE(state.generation,0),state.refreshed_at
		FROM game_products product
		LEFT JOIN catalog_entity_type_stats stats ON stats.product_id=product.id AND stats.locale='ru_RU'
		LEFT JOIN catalog_read_model_state state ON state.product_id=product.id
		WHERE product.slug='wow'
		GROUP BY state.status,state.generation,state.refreshed_at`).Scan(
		&result.EntityCount, &result.LocalizedCount, &result.DescribedCount,
		&result.TooltipCount, &result.IconCount, &result.RelationshipCount,
		&result.ReadModelStatus, &result.Generation, &result.RefreshedAt,
	)
	if err != nil {
		return result, err
	}
	if err := h.postgres.QueryRow(ctx, `
		SELECT build.version FROM game_builds build
		JOIN game_products product ON product.id=build.product_id
		WHERE product.slug='wow'
		ORDER BY build.is_active DESC,build.build_number DESC LIMIT 1`).Scan(&result.ActiveBuildVersion); err != nil {
		return result, err
	}
	rows, err := h.postgres.Query(ctx, `
		SELECT id,status,current_stage,publication_ready,started_at,finished_at
		FROM catalog_pipeline_runs WHERE product='wow' ORDER BY id DESC LIMIT 1`)
	if err != nil {
		return result, err
	}
	defer rows.Close()
	if rows.Next() {
		if err := rows.Scan(&result.LastPipelineRunID, &result.PipelineStatus, &result.PipelineStage,
			&result.PublicationReady, &result.PipelineStartedAt, &result.PipelineFinishedAt); err != nil {
			return result, err
		}
	}
	if err := rows.Err(); err != nil {
		return result, err
	}
	importRows, err := h.postgres.Query(ctx, `
		SELECT run.id::text,run.source,build.version,run.status,
			COALESCE(run.parameters->'entity_types','[]'::jsonb),
			COALESCE(run.parameters->'locales','[]'::jsonb),
			run.records_seen,run.records_written,
			run.snapshot_id::text,run.started_at,run.finished_at,run.error_summary,
			run.failure_code,run.failure_retryable,run.retry_after,
			COALESCE(queue.state,''),COALESCE(queue.resolution_code,''),COALESCE(queue.resolution_summary,'')
		FROM catalog_import_runs run
		JOIN game_products product ON product.id=run.product_id AND product.slug='wow'
		JOIN game_builds build ON build.id=run.build_id
		LEFT JOIN catalog_import_failure_queue queue ON queue.import_run_id=run.id
		ORDER BY run.started_at DESC,run.id DESC
		LIMIT 8`)
	if err != nil {
		return result, err
	}
	defer importRows.Close()
	result.Imports = make([]catalogImportStatus, 0, 8)
	snapshotIDs := make([]string, 0, 8)
	snapshotByImport := make([]string, 0, 8)
	for importRows.Next() {
		var item catalogImportStatus
		var entityTypesJSON, localesJSON []byte
		var snapshotID *string
		if err := importRows.Scan(
			&item.ID, &item.Source, &item.BuildVersion, &item.Status, &entityTypesJSON, &localesJSON,
			&item.RecordsSeen, &item.RecordsWritten, &snapshotID,
			&item.StartedAt, &item.FinishedAt, &item.ErrorSummary,
			&item.FailureCode, &item.FailureRetryable, &item.RetryAfter, &item.FailureQueueState,
			&item.ResolutionCode, &item.ResolutionSummary,
		); err != nil {
			return result, err
		}
		if err := json.Unmarshal(entityTypesJSON, &item.EntityTypes); err != nil {
			return result, err
		}
		if err := json.Unmarshal(localesJSON, &item.Locales); err != nil {
			return result, err
		}
		key := ""
		if snapshotID != nil {
			key = *snapshotID
			snapshotIDs = append(snapshotIDs, key)
		}
		snapshotByImport = append(snapshotByImport, key)
		result.Imports = append(result.Imports, item)
	}
	if err := importRows.Err(); err != nil {
		return result, err
	}
	importRows.Close()
	activity, err := h.catalogImportActivity(ctx, snapshotIDs)
	if err != nil {
		// A timed-out activity scan degrades only the live counters.
		slog.Warn("aggregate catalog import activity", "error", err)
		result.Warnings = append(result.Warnings, "import_activity_skipped")
		activity = map[string][2]any{}
	}
	for index := range result.Imports {
		entry, ok := activity[snapshotByImport[index]]
		if !ok {
			continue
		}
		if count, ok := entry[0].(int64); ok {
			result.Imports[index].LiveSourceRecords = count
		}
		if last, ok := entry[1].(*time.Time); ok {
			result.Imports[index].LastActivityAt = last
		}
	}
	return result, nil
}

func (h *Handler) tierlist(w http.ResponseWriter, r *http.Request) {
	if _, ok := h.authorize(w, r); !ok {
		return
	}
	activity := r.URL.Query().Get("activity")
	role := r.URL.Query().Get("role")
	if activity != "" && activity != "raid" && activity != "mythic_plus" {
		writeError(w, http.StatusBadRequest, "invalid_activity", "Неизвестный тип активности")
		return
	}
	if role != "" && role != "dps" && role != "healer" && role != "tank" {
		writeError(w, http.StatusBadRequest, "invalid_role", "Неизвестная роль")
		return
	}
	rows, err := h.postgres.Query(r.Context(), `
		SELECT e.activity, e.role, e.tier, e.rank_in_tier, e.class_name, e.class_slug,
		       e.spec_name, e.spec_slug, e.badge_slug, e.guide_title, e.guide_url,
		       e.source_url
		FROM datasets d JOIN tierlist_entries e ON e.snapshot_id = d.current_snapshot_id
		WHERE d.slug = 'tierlist-wowhead'
		  AND ($1 = '' OR e.activity = $1) AND ($2 = '' OR e.role = $2)
		ORDER BY e.activity, e.role, CASE e.tier WHEN 'S' THEN 0 WHEN 'A' THEN 1 WHEN 'B' THEN 2 WHEN 'C' THEN 3 WHEN 'D' THEN 4 ELSE 5 END,
		         e.rank_in_tier, e.class_name, e.spec_name`, activity, role)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "dataset_unavailable", "Не удалось загрузить тир-лист")
		return
	}
	defer rows.Close()
	entries := make([]tierlistEntry, 0, 80)
	for rows.Next() {
		var entry tierlistEntry
		if err := rows.Scan(&entry.Activity, &entry.Role, &entry.Tier, &entry.RankInTier,
			&entry.ClassName, &entry.ClassSlug, &entry.SpecName, &entry.SpecSlug, &entry.BadgeSlug,
			&entry.GuideTitle, &entry.GuideURL, &entry.SourceURL); err != nil {
			writeError(w, http.StatusInternalServerError, "dataset_unavailable", "Не удалось прочитать тир-лист")
			return
		}
		entries = append(entries, entry)
	}
	writeJSON(w, http.StatusOK, map[string]any{"data": entries, "count": len(entries)})
}

func (h *Handler) archonTierlist(w http.ResponseWriter, r *http.Request) {
	if _, ok := h.authorize(w, r); !ok {
		return
	}
	activity := r.URL.Query().Get("activity")
	role := r.URL.Query().Get("role")
	difficulty := r.URL.Query().Get("difficulty")
	if activity != "" && activity != "raid" && activity != "mythic_plus" {
		writeError(w, http.StatusBadRequest, "invalid_activity", "Неизвестный тип активности")
		return
	}
	if role != "" && role != "dps" && role != "healer" && role != "tank" {
		writeError(w, http.StatusBadRequest, "invalid_role", "Неизвестная роль")
		return
	}
	if difficulty != "" && difficulty != "10" && difficulty != "normal" && difficulty != "heroic" && difficulty != "mythic" {
		writeError(w, http.StatusBadRequest, "invalid_difficulty", "Неизвестная сложность")
		return
	}
	rows, err := h.postgres.Query(r.Context(), `
		SELECT e.activity, e.difficulty, e.role, e.rank, e.tier,
		       e.tier_assignments, e.spec_id, e.class_name, e.class_slug,
		       e.spec_name, e.spec_slug, e.icon_slug, e.build_url, e.source_url,
		       e.score::double precision, e.dps::double precision, e.hps::double precision,
		       e.survivability::double precision, e.popularity::double precision,
		       e.parses, e.max_key, e.source_updated_at
		FROM datasets d
		JOIN archon_tierlist_entries e ON e.snapshot_id = d.current_snapshot_id
		WHERE d.slug = 'tierlist-archon'
		  AND ($1 = '' OR e.activity = $1)
		  AND ($2 = '' OR e.role = $2)
		  AND ($3 = '' OR e.difficulty = $3)
		ORDER BY e.activity, e.difficulty, e.role,
		         CASE e.tier WHEN 'S' THEN 0 WHEN 'A' THEN 1 WHEN 'B' THEN 2 WHEN 'C' THEN 3 ELSE 4 END,
		         e.rank, e.class_name, e.spec_name`, activity, role, difficulty)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "dataset_unavailable", "Не удалось загрузить Tierlist Archon")
		return
	}
	defer rows.Close()
	entries := make([]archonTierlistEntry, 0, 160)
	for rows.Next() {
		var entry archonTierlistEntry
		var assignments []byte
		if err := rows.Scan(
			&entry.Activity, &entry.Difficulty, &entry.Role, &entry.Rank, &entry.Tier,
			&assignments, &entry.SpecID, &entry.ClassName, &entry.ClassSlug,
			&entry.SpecName, &entry.SpecSlug, &entry.IconSlug, &entry.BuildURL,
			&entry.SourceURL, &entry.Score, &entry.DPS, &entry.HPS, &entry.Survivability,
			&entry.Popularity, &entry.Parses, &entry.MaxKey, &entry.SourceUpdatedAt,
		); err != nil {
			writeError(w, http.StatusInternalServerError, "dataset_unavailable", "Не удалось прочитать Tierlist Archon")
			return
		}
		if err := json.Unmarshal(assignments, &entry.TierAssignments); err != nil {
			writeError(w, http.StatusInternalServerError, "dataset_unavailable", "Повреждены данные тиров Archon")
			return
		}
		entries = append(entries, entry)
	}
	if err := rows.Err(); err != nil {
		writeError(w, http.StatusInternalServerError, "dataset_unavailable", "Не удалось загрузить Tierlist Archon")
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"data": entries, "count": len(entries)})
}

func (h *Handler) authorize(w http.ResponseWriter, r *http.Request) (auth.User, bool) {
	cookie, err := r.Cookie(sessionCookie)
	if err != nil {
		writeError(w, http.StatusUnauthorized, "unauthorized", "Требуется вход")
		return auth.User{}, false
	}
	user, err := h.auth.Authenticate(r.Context(), cookie.Value)
	if err != nil {
		writeError(w, http.StatusUnauthorized, "unauthorized", "Сессия истекла")
		return auth.User{}, false
	}
	return user, true
}

func (h *Handler) datasetSummary(ctx context.Context) (datasetSummary, error) {
	var value datasetSummary
	err := h.postgres.QueryRow(ctx, `
		SELECT d.id::text, d.slug, d.name, d.source_name, d.last_attempt_at, d.last_success_at,
		       d.last_error_code, d.last_error_summary, COALESCE(s.page_count, 0),
		       COALESCE(s.record_count, 0), COALESCE(s.unique_spec_count, 0), s.source_fetched_at
		FROM datasets d LEFT JOIN dataset_snapshots s ON s.id = d.current_snapshot_id
		WHERE d.slug = 'tierlist-wowhead'`).Scan(&value.ID, &value.Slug, &value.Name, &value.SourceName,
		&value.LastAttemptAt, &value.LastSuccessAt, &value.LastErrorCode, &value.LastErrorSummary,
		&value.PageCount, &value.RecordCount, &value.UniqueSpecCount, &value.SourceFetchedAt)
	return value, err
}

func (h *Handler) datasetRuns(ctx context.Context, slug string) ([]datasetRun, error) {
	rows, err := h.postgres.Query(ctx, `
		SELECT r.id::text, r.trigger, r.status, r.scheduled_for, r.started_at, r.finished_at,
		       r.page_count, r.record_count, r.unique_spec_count, r.error_summary
		FROM dataset_runs r JOIN datasets d ON d.id = r.dataset_id
		WHERE d.slug = $1 ORDER BY r.created_at DESC LIMIT 12`, slug)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	result := make([]datasetRun, 0, 12)
	for rows.Next() {
		var run datasetRun
		if err := rows.Scan(&run.ID, &run.Trigger, &run.Status, &run.ScheduledFor, &run.StartedAt,
			&run.FinishedAt, &run.PageCount, &run.RecordCount, &run.UniqueSpecCount, &run.ErrorSummary); err != nil {
			return nil, err
		}
		result = append(result, run)
	}
	return result, rows.Err()
}

func sameOrigin(r *http.Request) bool {
	origin := r.Header.Get("Origin")
	if origin == "" {
		return true
	}
	parsed, err := url.Parse(origin)
	if err != nil {
		return false
	}
	return strings.EqualFold(parsed.Host, r.Host) && parsed.Scheme == "https"
}

func writeJSON(w http.ResponseWriter, status int, value any) {
	httpjson.Write(w, status, httpjson.NoStore, value)
}

func writeError(w http.ResponseWriter, status int, code, message string) {
	writeJSON(w, status, map[string]string{"code": code, "message": message})
}
