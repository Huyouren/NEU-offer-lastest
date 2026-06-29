import unittest

from config import Config, config


class TestingConfig(Config):
    TESTING = True
    WTF_CSRF_ENABLED = False
    SQLALCHEMY_DATABASE_URI = "sqlite:///:memory:"


config["testing"] = TestingConfig

from app import create_app, db  # noqa: E402
from app.models import Application, Job, User  # noqa: E402


class CompanyApiTestCase(unittest.TestCase):
    def setUp(self):
        self.app = create_app("testing")
        self.client = self.app.test_client()

        with self.app.app_context():
            db.drop_all()
            db.create_all()

            self.student = User(
                username="student",
                email="student@example.com",
                role="student",
                real_name="Student",
                student_id="20260001",
                major="Software Engineering",
                grade="2026",
                is_verified=True,
            )
            self.student.set_password("123456")

            self.company = User(
                username="company",
                email="company@example.com",
                role="company",
                company_name="Neu Tech",
                company_description="Campus recruiting partner",
                is_verified=True,
            )
            self.company.set_password("123456")

            self.other_company = User(
                username="other_company",
                email="other@example.com",
                role="company",
                company_name="Other Tech",
                is_verified=True,
            )
            self.other_company.set_password("123456")

            db.session.add_all([self.student, self.company, self.other_company])
            db.session.flush()

            self.backend_job = Job(
                title="Backend Engineer",
                company_name="Neu Tech",
                job_type="fulltime",
                location="Shenyang",
                salary_range="12k-18k",
                description="Build services",
                requirements="Python",
                status="active",
                publisher_id=self.company.id,
            )
            self.frontend_job = Job(
                title="Frontend Intern",
                company_name="Neu Tech",
                job_type="internship",
                location="Dalian",
                salary_range="180/day",
                description="Build pages",
                requirements="Angular",
                status="closed",
                publisher_id=self.company.id,
            )
            self.other_job = Job(
                title="Hidden Job",
                company_name="Other Tech",
                job_type="fulltime",
                location="Beijing",
                description="Should not appear",
                status="active",
                publisher_id=self.other_company.id,
            )
            db.session.add_all([self.backend_job, self.frontend_job, self.other_job])
            db.session.flush()

            db.session.add_all(
                [
                    Application(
                        job_id=self.backend_job.id,
                        user_id=self.student.id,
                        status="submitted",
                        cover_letter="I like backend.",
                    ),
                    Application(
                        job_id=self.frontend_job.id,
                        user_id=self.student.id,
                        status="interview",
                        cover_letter="I like frontend.",
                    ),
                    Application(
                        job_id=self.other_job.id,
                        user_id=self.student.id,
                        status="accepted",
                        cover_letter="Other company application.",
                    ),
                ]
            )
            db.session.commit()

    def tearDown(self):
        with self.app.app_context():
            db.session.remove()
            db.drop_all()

    def login(self, username, password="123456"):
        response = self.client.post(
            "/api/v1/auth/login",
            json={"username": username, "password": password},
        )
        self.assertEqual(response.status_code, 200, response.get_json())
        return response.get_json()["data"]["token"]

    def auth_headers(self, username):
        return {"Authorization": f"Bearer {self.login(username)}"}

    def test_company_overview_summarizes_only_current_company_work(self):
        response = self.client.get(
            "/api/v1/company/overview",
            headers=self.auth_headers("company"),
        )

        self.assertEqual(response.status_code, 200, response.get_json())
        payload = response.get_json()["data"]
        self.assertEqual(payload["profile"]["company_name"], "Neu Tech")
        self.assertEqual(payload["cards"]["total_jobs"], 2)
        self.assertEqual(payload["cards"]["active_jobs"], 1)
        self.assertEqual(payload["cards"]["total_applications"], 2)
        self.assertEqual(payload["pipeline"]["submitted"], 1)
        self.assertEqual(payload["pipeline"]["interview"], 1)
        self.assertEqual(len(payload["jobs"]), 2)
        self.assertEqual(len(payload["recent_applications"]), 2)
        self.assertNotIn("Hidden Job", [item["job"]["title"] for item in payload["recent_applications"]])

    def test_company_applications_supports_status_filter(self):
        response = self.client.get(
            "/api/v1/company/applications?status=interview",
            headers=self.auth_headers("company"),
        )

        self.assertEqual(response.status_code, 200, response.get_json())
        payload = response.get_json()["data"]
        self.assertEqual(payload["pagination"]["total"], 1)
        self.assertEqual(payload["applications"][0]["status"], "interview")
        self.assertEqual(payload["applications"][0]["job"]["title"], "Frontend Intern")

    def test_company_area_rejects_student_users(self):
        response = self.client.get(
            "/api/v1/company/overview",
            headers=self.auth_headers("student"),
        )

        self.assertEqual(response.status_code, 403)


if __name__ == "__main__":
    unittest.main()
