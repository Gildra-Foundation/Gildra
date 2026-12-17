import importlib.util
import os
import pathlib
import tempfile
import unittest
from unittest.mock import patch

spec=importlib.util.spec_from_file_location('forever_import',pathlib.Path(__file__).with_name('import.py'))
module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)
SOURCE=pathlib.Path(os.environ.get('FOREVER_SOURCE','/tmp/forever-platform-20261111/DATA/sources'))

class SnapshotTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):cls.rows,cls.evidence=module.normalize(SOURCE)
    def test_missing_goals_require_exact_identity_and_do_not_replace_native_text(self):
        row = {"name": {"en": "Original"}}
        goals = {"1": dict(en="Other", goal="New", text="Цель")}
        module.add_goals({("quest", 1): row}, goals)
        self.assertNotIn("description", row)
        goals["1"]["en"] = "Original"
        row["description"] = {"en": "Native"}
        module.add_goals({("quest", 1): row}, goals)
        self.assertEqual(row["description"], {"en": "Native"})
        self.assertIn("60", self.rows["quest", 7813]["description"]["ru"])
        self.assertIn("Dead Drop", self.rows["quest", 78307]["description"]["en"])

    def test_pinned_spell_descriptions(self):
        for (kind, _), row in self.rows.items():
            if kind == "spell" and row.get("description", {}).get("en"):
                self.assertTrue(row["description"]["ru"].strip(), row["id"])
        # The newer tooltip says 1%, the published snapshot says 6%.
        self.assertIn("6%", self.rows["spell", 16256]["description"]["ru"])
        self.assertIn("0,5%", self.rows["spell", 1323967]["description"]["ru"])
        self.assertIn("отсутствует", self.rows["spell", 457021]["description"]["ru"])

    def test_dictionary_guards(self):
        row = dict(name={"en": "Original"}, description={"en": "New"})
        rows = {("quest", 1): row}
        entry = dict(en="Changed", ru="Название", objective="Old", text="Цель")
        source = {"quest": {"1": entry}}
        module.apply_dictionary(rows, source)
        self.assertNotIn("ru", row["name"])
        entry.update(en="Original", resolved="Other")
        with self.assertRaises(ValueError):
            module.apply_dictionary(rows, source)
        del entry["resolved"]
        module.apply_dictionary(rows, source)
        self.assertEqual(row["name"]["ru"], "Название")
        self.assertNotIn("ru", row["description"])

    def test_npc_and_quest_localization(self):
        for (kind, _), row in self.rows.items():
            if kind not in ("npc", "quest"):
                continue
            self.assertTrue(row["name"]["ru"])
            self.assertNotRegex(row["name"]["en"], r"^(Creature|Npc|Quest) #[0-9]+$")
            if kind == "quest":
                self.assertTrue(row["description"]["en"] and row["description"]["ru"])
                self.assertNotIn("|4", row["description"]["ru"])

    def test_name_coverage_and_provenance(self):
        for row in self.rows.values():
            name = row["name"]
            self.assertTrue(name["ru"].strip(), (row["type"], row["id"]))
            self.assertNotRegex(name["ru"], r"^\[.*\]$")
            if name.get("editorial"):
                self.assertNotEqual(name["ru"], name["en"])
                self.assertRegex(name["ru"], "[А-Яа-яЁё]")

    def test_measured_client_totals(self):
        self.assertEqual(self.evidence['inventory']['item']['sourceTotal'],23339)
        self.assertEqual(self.evidence['inventory']['spell']['sourceTotal'],32110)
        for kind,data in self.evidence['inventory'].items():self.assertEqual(data['sourceTotal'],data['imported']+data['excluded'])
    def test_no_cross_edition_or_dangling_relations(self):
        for r in self.rows.values():
            self.assertEqual(r['edition'],'forever');self.assertEqual(r['build'],'1.60.1.70862')
            for edge in r['relations']:self.assertIn((edge['type'],edge['id']),self.rows)
            self.assertNotRegex(r['name'].get('ru',''),r'Quest #\d+')
    def test_quest_classic_fields_do_not_leak(self):
        quest=self.rows['quest',8]
        self.assertEqual(quest['level'],5)
        self.assertNotIn('requiredLevel',quest) # minimum level is Classic, not confirmed Forever
        self.assertNotIn('desc',quest)
        self.assertFalse(any(x['kind']=='next' and x['id']==590 for x in quest['relations']))
        self.assertIn(('quest',1149),self.rows) # Test of Faith is a real quest
        self.assertIn(('quest',98223),self.rows) # Old Habits is a real quest
    def test_recipe_products_and_reagents(self):
        self.assertTrue(any(e.get('quantityRange')==[1,3] for e in self.rows['recipe',3931]['relations'] if e['kind']=='creates'))
        r=self.rows['recipe',1245250]
        self.assertTrue(any(x['id']==247755 and x['kind']=='creates' for x in r['relations']))
        self.assertTrue(any(x['id']==765 and x['quantity']==1 and x['kind']=='reagent' for x in r['relations']))
    def test_source_shard_identity_mismatch_fails(self):
        original_read=module.read
        for filename in ['spells/0.json','questguides/0.json']:
            def corrupt(root,name):
                data=original_read(root,name)
                if name==filename:
                    first=next(iter(data));data[first]['id']=int(first)+1
                return data
            with self.subTest(filename=filename),patch.object(module,'read',side_effect=corrupt):
                with self.assertRaisesRegex(ValueError,'Corrupt .* shard'):module.normalize(SOURCE)
    def test_every_recipe_has_current_spell(self):
        for (kind,ident),row in self.rows.items():
            if kind=='recipe':
                self.assertIn(('spell',ident),self.rows)
                self.assertTrue(any(e['type']=='spell' and e['id']==ident and e['kind']=='ability' for e in row['relations']))
    def test_import_idempotence(self):
        with tempfile.TemporaryDirectory() as d:
            a=module.write_snapshot(SOURCE,pathlib.Path(d)/'a');b=module.write_snapshot(SOURCE,pathlib.Path(d)/'b')
            self.assertEqual(a,b)
            for name in a['files']:self.assertEqual((pathlib.Path(d)/'a'/name).read_bytes(),(pathlib.Path(d)/'b'/name).read_bytes())

if __name__=='__main__':unittest.main()
