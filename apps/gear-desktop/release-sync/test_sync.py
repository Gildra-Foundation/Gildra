import unittest
from unittest.mock import patch, Mock
from pathlib import Path
import tempfile
import sync

class Release(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        for key, value in dict(state=Path(temp.name),current=Mock(return_value="a"*40),api=Mock()).items():
            p=patch.object(sync,key,value)
            p.start()
            self.addCleanup(p.stop)
        sync.sync()
        sync.api.assert_not_called()

    def compare(self, status, result=None):
        sync.api.side_effect=[{"status":"identical"},{"object":{"sha":"b"*40}},{"status":status},result]

    def test_merge_once(self):
        self.compare("diverged",{"sha":"c"*40})
        sync.sync()
        self.assertEqual(sync.api.call_args.args[:3],("merges","base=desktop/gear-planner-windows","head="+"a"*40))
        sync.sync()
        self.assertEqual(sync.api.call_count,4)

    def test_already_included(self):
        self.compare("ahead")
        sync.sync()
        self.assertEqual(sync.api.call_count,3)
        self.assertEqual(sync.read("synced"),"a"*40)

    def test_conflict(self):
        self.compare("diverged",RuntimeError("409"))
        with self.assertRaises(RuntimeError): sync.sync()
        self.assertFalse(sync.read("synced"))

    def test_unhealthy(self):
        sync.current.return_value=None
        sync.sync()
        sync.api.assert_not_called()
        self.assertFalse(sync.read("candidate"))

    def test_superseded(self):
        sync.current.side_effect=["a"*40,"d"*40]
        self.compare("behind")
        sync.sync()
        self.assertEqual(sync.api.call_count,3)
        self.assertFalse(sync.read("synced"))

    def test_unpublished(self):
        sync.api.return_value={"status":"behind"}
        with self.assertRaises(RuntimeError): sync.sync()
        self.assertEqual(sync.api.call_count,1)

if __name__=="__main__": unittest.main()
