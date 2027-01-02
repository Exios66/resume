"""Unit tests of the experience-scored ledger, using temporary session state."""
import contextlib
import io
import json
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "scripts" / "hillclimb"))

import ledger  # noqa: E402


class LedgerSession(unittest.TestCase):
    def setUp(self):
        self.directory = tempfile.TemporaryDirectory()
        self.addCleanup(self.directory.cleanup)
        self.root = Path(self.directory.name)
        ledger.LOG = self.root / "autoresearch.jsonl"
        ledger.RUN_LOG = self.root / "run.log"
        ledger.ROOT = self.root

    def write_run_log(self, **metrics):
        ledger.RUN_LOG.write_text(
            "".join(f"METRIC {name}={value}\n" for name, value in metrics.items()), encoding="utf-8")

    def records(self):
        return [json.loads(line) for line in ledger.LOG.read_text(encoding="utf-8").splitlines()]

    def out(self, function, *args):
        buffer = io.StringIO()
        with contextlib.redirect_stdout(buffer):
            function(*args)
        return buffer.getvalue()

    def test_default_segment_keeps_the_polish_primary(self):
        self.out(ledger.cmd_segment, "polish")
        self.write_run_log(polish_defects=2, render_s=45)
        self.out(ledger.cmd_log, "keep", "baseline")
        config = self.records()[0]
        self.assertEqual(config["metricName"], "polish_defects")
        self.assertNotIn("gates", config)
        run = self.records()[-1]
        self.assertEqual((run["metric"], run["status"]), (2, "keep"))
        self.assertEqual(run["metrics"]["render_s"], 45)

    def test_experience_segment_scores_its_own_metric_with_a_gate(self):
        self.out(ledger.cmd_segment, "experience", "--metric", "experience_gaps", "--gate", "polish_defects=0")
        config = self.records()[0]
        self.assertEqual(config["metricName"], "experience_gaps")
        self.assertEqual(config["gates"], {"polish_defects": 0})
        self.write_run_log(polish_defects=0, experience_gaps=19, images_without_size=0)
        self.out(ledger.cmd_log, "keep", "baseline")
        run = self.records()[-1]
        self.assertEqual((run["metric"], run["status"]), (19, "keep"))
        self.assertEqual(run["metrics"]["polish_defects"], 0)
        self.assertEqual(run["metrics"]["images_without_size"], 0)
        self.assertEqual(self.out(ledger.cmd_best).strip(), "19")

    def test_gate_failure_and_missing_scored_metric_stop_the_log(self):
        self.out(ledger.cmd_segment, "experience", "--metric", "experience_gaps", "--gate", "polish_defects=0")
        self.write_run_log(polish_defects=2, experience_gaps=19)
        with self.assertRaises(SystemExit) as failed:
            ledger.cmd_log("keep", "over the gate")
        self.assertIn("gate failed: polish_defects=2 > 0", str(failed.exception))
        self.write_run_log(images_without_size=0)
        with self.assertRaises(SystemExit) as missing:
            ledger.cmd_log("keep", "no scored metric")
        self.assertIn("run.log has no METRIC experience_gaps", str(missing.exception))
        self.assertEqual(len(self.records()), 2, "failed logs must not append a run record")

    def test_checks_failed_and_crash_log_without_gate_or_metric_requirements(self):
        self.out(ledger.cmd_segment, "experience", "--metric", "experience_gaps", "--gate", "polish_defects=0")
        self.write_run_log(polish_defects=2, experience_gaps=19)
        self.out(ledger.cmd_log, "checks_failed", "gate breach recorded for the verdict")
        failed = self.records()[-1]
        self.assertEqual((failed["metric"], failed["status"]), (19, "checks_failed"))
        self.assertEqual(failed["metrics"]["polish_defects"], 2)
        ledger.RUN_LOG.unlink()
        self.out(ledger.cmd_log, "crash", "benchmark died before metrics")
        crash = self.records()[-1]
        self.assertIsNone(crash["metric"])
        self.assertEqual(crash["metrics"], {})

    def test_crash_without_the_scored_metric_logs_in_a_segment_with_history(self):
        """A crash after three scored runs has no score; confidence must skip it, not sort None."""
        self.out(ledger.cmd_segment, "experience", "--metric", "excellence_gaps")
        for gaps in (7, 6, 6):
            self.write_run_log(polish_defects=0, excellence_gaps=gaps)
            self.out(ledger.cmd_log, "keep", f"scored {gaps}")
        self.write_run_log(polish_defects=0, gz_home=9926)  # the audit died before excellence_gaps
        self.out(ledger.cmd_log, "crash", "excellence audit timed out")
        crash = self.records()[-1]
        self.assertEqual((crash["status"], crash["metric"], crash["confidence"]), ("crash", None, None))
        self.assertEqual(crash["metrics"]["gz_home"], 9926)
        self.write_run_log(polish_defects=0, excellence_gaps=5)
        self.out(ledger.cmd_log, "keep", "scored after the crash")
        self.assertEqual(self.records()[-1]["confidence"], ledger.confidence([7, 6, 6, 5]))

    def test_the_benchmark_learns_whether_a_segment_needs_a_museum_metric(self):
        def uses():
            with self.assertRaises(SystemExit) as done:
                ledger.cmd_uses("museum_")
            return done.exception.code == 0
        self.assertFalse(uses(), "no segment yet")
        self.out(ledger.cmd_segment, "scored", "--metric", "museum_gaps", "--gate", "polish_defects=0")
        self.assertTrue(uses())
        self.out(ledger.cmd_segment, "gated", "--metric", "excellence_gaps", "--gate", "museum_gaps=20")
        self.assertTrue(uses())
        self.out(ledger.cmd_segment, "neither", "--metric", "excellence_gaps", "--gate", "polish_defects=0")
        self.assertFalse(uses())

    def test_the_commands_the_benchmark_calls_are_reached_by_name(self):
        self.out(ledger.main, ["segment", "scored", "--metric", "museum_gaps", "--gate", "polish_defects=0"])
        for prefix, code in (("museum_", 0), ("polish_", 0), ("lower_", 1)):
            with self.assertRaises(SystemExit) as done:
                ledger.main(["uses", prefix])
            self.assertEqual(done.exception.code, code, prefix)
        self.assertEqual(self.out(ledger.main, ["next"]).strip(), "0")
        self.assertEqual(self.out(ledger.main, ["best"]).strip(), "none")

    def test_segment_option_and_status_use_the_segment_metric(self):
        with self.assertRaises(SystemExit) as bad:
            self.out(ledger.cmd_segment, "experience", "--primary", "experience_gaps")
        self.assertIn("unknown segment option", str(bad.exception))
        self.out(ledger.cmd_segment, "experience", "--metric", "experience_gaps", "--gate", "polish_defects=0")
        self.write_run_log(polish_defects=0, experience_gaps=19)
        self.out(ledger.cmd_log, "keep", "baseline")
        status = self.out(ledger.cmd_status)
        self.assertIn("SEGMENT=0", status)
        self.assertIn("BEST=19 at unknown", status)
        self.assertIn("VERDICT=continue", status)
        table = self.out(ledger.cmd_table)
        self.assertIn("| metric |", table)
        self.assertIn("| 0 | 0 | baseline | 19 | keep |", table)


if __name__ == "__main__":
    unittest.main()
