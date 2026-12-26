import unittest
from scripts.plan_day import calculate
import json
from pathlib import Path


class VisitOrderTests(unittest.TestCase):
    def test_reversed_week(self):
        week = json.loads(Path("datasets/week-routes.json").read_text(encoding="utf8"))
        for day, plan in enumerate(week):
            ids = [stop["lead_id"] for stop in plan["schedule"][:-1]]
            result = calculate({"date": f"2027-01-{day+3:02}", "ids": ids[::-1]})
            self.assertEqual(result, plan)
            distances = [s["office_meters"] for s in result["schedule"][:-1]]
            self.assertEqual(plan["order_adjusted"], distances != sorted(distances))
            self.assertLessEqual(result["return_time"], 42600)

    def test_duplicate(self):
        with self.assertRaisesRegex(ValueError, "different businesses"):
            calculate({"date":"2027-01-03", "ids":["KMC-D052"]*2})
