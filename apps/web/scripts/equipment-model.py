"""Generate server-only display indexes from Wago DB2 CSVs, one build at a time.

Download ItemAppearance and ItemModifiedAppearance from
https://wago.tools/db2/{table}/csv?build={build} into {root}/{build}/{table}.csv.
Run python3 scripts/equipment-model.py {root} from apps/web.
"""
import csv
import gzip
import struct
import sys
from pathlib import Path

for edition, build in [('forever','1.60.1.70862'), ('retail','12.1.7.71401')]:
    source = Path(sys.argv[1]) / build
    with (source / 'ItemAppearance.csv').open() as f:
        displays = {int(r['ID']):int(r['ItemDisplayInfoID']) for r in csv.DictReader(f)}
    base, variants = {}, {}
    with (source / 'ItemModifiedAppearance.csv').open() as f:
        for row in csv.DictReader(f):
            item, key = int(row['ItemID']), int(row['ID'])
            display = displays.get(int(row['ItemAppearanceID']))
            if not display:
                continue
            if int(row['ItemAppearanceModifierID']) == 0:
                base[item] = display
            if edition == 'retail':
                variants[key] = (item, display)
    assert base[19019] == 30606
    # Direct item lookup followed by (item, display) pairs indexed by modified appearance.
    size = max(base)+1
    buf = bytearray(4*(1+size+2*(max(variants,default=0)+1)))
    struct.pack_into('<I',buf,0,size)
    for item, display in base.items():
        struct.pack_into('<I',buf,4*(1+item),display)
    for key, pair in variants.items():
        struct.pack_into('<II',buf,4*(1+size+2*key),*pair)
    Path('data/wow/equipment-model',edition+'.bin.gz').write_bytes(gzip.compress(buf,mtime=0))
