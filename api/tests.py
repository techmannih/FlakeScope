from django.test import Client, TestCase
from django.core.management import call_command
from .models import Result


class ResultTests(TestCase):
    def record(self, passed, project="web", test="login", commit="abc1234"):
        return self.client.post("/api/results", {
            "project": project, "test": test, "commit": commit, "passed": passed,
        }, content_type="application/json")

    def flaky(self):
        return self.client.get("/api/results").json()["flaky"]

    def test_pass_and_failure_on_one_commit(self):
        self.assertEqual(self.record(True).status_code, 201)
        self.record(False, commit="ABC1234")
        self.record(False)
        self.assertEqual(self.flaky(), [
            {"project": "web", "test": "login", "commit": "abc1234"}
        ])

    def test_different_projects_tests_and_commits_stay_separate(self):
        self.record(True)
        self.record(False, project="api")
        self.record(False, test="logout")
        self.record(False, commit="abc1235")
        self.assertEqual(self.flaky(), [])

    def test_consistent_failure_is_not_flaky(self):
        self.record(False)
        self.record(False)
        self.assertEqual(self.flaky(), [])

    def test_invalid_data_is_rejected(self):
        self.assertEqual(self.record(True, commit="xyz").status_code, 400)
        self.assertEqual(self.record(True, test="  ").status_code, 400)
        self.assertEqual(Result.objects.count(), 0)

    def test_csrf_on_write(self):
        self.client = Client(enforce_csrf_checks=True)
        self.assertEqual(self.record(True).status_code, 403)

    def test_starting_twice_keeps_existing_runs(self):
        call_command("seed_demo")
        count = Result.objects.count()
        call_command("seed_demo")
        self.assertEqual(Result.objects.count(), count)
        self.assertEqual(len(self.flaky()), 2)

    def test_demo_isolates_browser_history(self):
        with self.settings(PUBLIC_DEMO=True):
            first = {"project":"api","test":"login","commit":"bc12345","passed":False}
            response = self.client.post("/api/results", {
                **first, "passed":True, "history":[first]
            }, content_type="application/json")
            self.assertEqual(response.status_code, 201)
            self.assertEqual(response.json()["flaky"][0]["test"], "login")
            self.assertEqual(self.client.get("/api/results").json()["runs"], [])
