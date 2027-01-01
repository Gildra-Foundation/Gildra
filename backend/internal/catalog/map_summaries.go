package catalog

import (
	"context"
	"strconv"
)

// Mark previewable maps in one lookup per page. The detail endpoint uses the
// same published build's MapID → UiMapID assignments and checked atlas files.
func (s *Service) resolveMapSummaries(ctx context.Context, cards []CardSummary) error {
	var builds []int64
	var maps []string
	var positions []int
	for i, card := range cards {
		if card.Type == "map" && card.Product == "wow" && card.BuildID != nil {
			builds = append(builds, *card.BuildID)
			maps = append(maps, strconv.FormatInt(card.ExternalID, 10))
			positions = append(positions, i)
		}
	}
	if len(positions) == 0 {
		return nil
	}
	rows, err := s.postgres.Query(ctx, `
 SELECT DISTINCT requested.ordinality, a.payload->>'UiMapID'
 FROM unnest($1::bigint[], $2::text[]) WITH ORDINALITY AS requested(build_id, map_id, ordinality)
 JOIN catalog_db2_rows a ON a.build_id=requested.build_id AND a.table_name='UiMapAssignment' AND a.locale='en_US'
 AND a.payload->>'MapID'=requested.map_id
 WHERE a.payload->>'UiMapID' IS NOT NULL`, builds, maps)
	if err != nil {
		return err
	}
	defer rows.Close()
	for rows.Next() {
		var n int
		var uiMapID string
		if err := rows.Scan(&n, &uiMapID); err != nil {
			return err
		}
		i := positions[n-1]
		if i >= 0 && worldMapPictures[uiMapID]["image_url"] != nil {
			cards[i].Highlights = append(cards[i].Highlights, Highlight{Key: "map_picture", Value: "1"})
			positions[n-1] = -1
		}
	}
	return rows.Err()
}
