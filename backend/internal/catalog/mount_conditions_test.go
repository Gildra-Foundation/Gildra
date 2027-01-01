package catalog

import "testing"

func TestMountTravelModes(t *testing.T) {
	values := map[int64]spellDescriptionValues{17: {Effects: map[int]spellEffectValue{1: {BasePoints: 60}}}}
	for _, tc := range []struct{ locale, raw, want string }{
		{"en_US", "$?j1g[Increases ground speed by $s1%.][]$?j1f[Increases flight speed by $s2%.][]$?j1s[Increases swim speed by $s3%.][]",
			"Increases ground speed by 60%. Increases flight speed. Increases swim speed."},
		{"ru_RU", "$?j1g[Скорость передвижения повышена на $s2%.][]$?j1f[Скорость полета повышена на $s1%.][]$?j1s[Скорость плавания повышена на $s3%.][]",
			"Скорость передвижения повышена. Скорость полета повышена на 60%. Скорость плавания повышена."},
		{"ru_RU", "$?j1s[Ускорение][]", "При плавании: Ускорение"},
	} {
		if got := resolveDescriptionText(tc.raw, 17, values, tc.locale); got != tc.want {
			t.Errorf("%s: got %q, want %q", tc.locale, got, tc.want)
		}
	}
}
