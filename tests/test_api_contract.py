import unittest

from config import Config, config


class TestingConfig(Config):
    TESTING = True
    WTF_CSRF_ENABLED = False
    SQLALCHEMY_DATABASE_URI = "sqlite:///:memory:"


config["testing"] = TestingConfig

from app import create_app, db  # noqa: E402
from app.models import AlumniRecord, Application, Job, Post, User  # noqa: E402


class ApiContractTestCase(unittest.TestCase):
    def setUp(self):
        self.app = create_app("testing")
        self.client = self.app.test_client()

        with self.app.app_context():
            db.drop_all()
            db.create_all()

            self.admin = User(
                username="admin",
                email="admin@example.com",
                role="admin",
                real_name="管理员",
                is_verified=True,
            )
            self.admin.set_password("admin123")

            self.student = User(
                username="student",
                email="student@example.com",
                role="student",
                real_name="学生",
                student_id="20260001",
                major="软件工程",
                grade="2026",
                is_verified=True,
            )
            self.student.set_password("123456")

            self.company = User(
                username="company",
                email="company@example.com",
                role="company",
                company_name="测试企业",
                company_description="用于 API 测试",
                is_verified=True,
            )
            self.company.set_password("123456")

            db.session.add_all([self.admin, self.student, self.company])
            db.session.flush()

            self.job = Job(
                title="后端开发工程师",
                company_name="测试企业",
                job_type="fulltime",
                location="沈阳",
                salary_range="12k-18k",
                description="负责后端服务开发",
                requirements="熟悉 Python 和 Flask",
                publisher_id=self.company.id,
                status="active",
            )
            self.post = Post(
                user_id=self.student.id,
                title="求问春招准备路线",
                content="想了解 Flask 和 Angular 项目怎么写进简历。",
                category="interview",
            )
            self.alumni = AlumniRecord(
                name="李同学",
                student_id="20201234",
                major="软件工程",
                graduation_year="2024",
                company="华为",
                position="软件工程师",
                location="深圳",
                salary_range="25-35万/年",
                description="重视项目能力。",
            )
            db.session.add_all([self.job, self.post, self.alumni])
            db.session.commit()

            self.job_id = self.job.id
            self.post_id = self.post.id
            self.alumni_id = self.alumni.id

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

    def auth_headers(self, username, password="123456"):
        return {"Authorization": f"Bearer {self.login(username, password)}"}

    def test_login_returns_token_and_current_user(self):
        token = self.login("student")

        response = self.client.get(
            "/api/v1/auth/me",
            headers={"Authorization": f"Bearer {token}"},
        )

        self.assertEqual(response.status_code, 200)
        payload = response.get_json()
        self.assertEqual(payload["data"]["user"]["username"], "student")
        self.assertEqual(payload["data"]["user"]["role"], "student")

    def test_jobs_api_supports_public_list_and_owner_protected_create_update_delete(self):
        list_response = self.client.get("/api/v1/jobs?keyword=后端&type=fulltime&page=1")
        self.assertEqual(list_response.status_code, 200)
        self.assertGreaterEqual(list_response.get_json()["data"]["pagination"]["total"], 1)

        forbidden_create = self.client.post(
            "/api/v1/jobs",
            json={
                "title": "前端实习生",
                "job_type": "internship",
                "location": "沈阳",
                "salary_range": "150-200元/天",
                "description": "参与 Angular 页面开发",
                "requirements": "熟悉 TypeScript",
            },
            headers=self.auth_headers("student"),
        )
        self.assertEqual(forbidden_create.status_code, 403)

        created = self.client.post(
            "/api/v1/jobs",
            json={
                "title": "前端实习生",
                "job_type": "internship",
                "location": "沈阳",
                "salary_range": "150-200元/天",
                "description": "参与 Angular 页面开发",
                "requirements": "熟悉 TypeScript",
            },
            headers=self.auth_headers("company"),
        )
        self.assertEqual(created.status_code, 201, created.get_json())
        new_job_id = created.get_json()["data"]["job"]["id"]

        updated = self.client.put(
            f"/api/v1/jobs/{new_job_id}",
            json={"title": "Angular 前端实习生", "status": "active"},
            headers=self.auth_headers("company"),
        )
        self.assertEqual(updated.status_code, 200)
        self.assertEqual(updated.get_json()["data"]["job"]["title"], "Angular 前端实习生")

        deleted = self.client.delete(
            f"/api/v1/jobs/{new_job_id}",
            headers=self.auth_headers("company"),
        )
        self.assertEqual(deleted.status_code, 200)

    def test_student_can_apply_and_company_can_manage_applications(self):
        apply_response = self.client.post(
            f"/api/v1/jobs/{self.job_id}/apply",
            json={"cover_letter": "我对这个岗位很感兴趣。"},
            headers=self.auth_headers("student"),
        )
        self.assertEqual(apply_response.status_code, 201, apply_response.get_json())

        with self.app.app_context():
            application_id = Application.query.filter_by(job_id=self.job_id).first().id

        student_apps = self.client.get(
            "/api/v1/applications/me",
            headers=self.auth_headers("student"),
        )
        self.assertEqual(student_apps.status_code, 200)
        self.assertEqual(len(student_apps.get_json()["data"]["applications"]), 1)

        company_apps = self.client.get(
            f"/api/v1/jobs/{self.job_id}/applications",
            headers=self.auth_headers("company"),
        )
        self.assertEqual(company_apps.status_code, 200)

        status_response = self.client.patch(
            f"/api/v1/applications/{application_id}/status",
            json={"status": "interview"},
            headers=self.auth_headers("company"),
        )
        self.assertEqual(status_response.status_code, 200)
        self.assertEqual(status_response.get_json()["data"]["application"]["status"], "interview")

    def test_posts_api_supports_reply_like_and_author_delete_only(self):
        detail_response = self.client.get(f"/api/v1/posts/{self.post_id}")
        self.assertEqual(detail_response.status_code, 200)

        reply_response = self.client.post(
            f"/api/v1/posts/{self.post_id}/replies",
            json={"content": "可以重点展示前后端分离改造。"},
            headers=self.auth_headers("company"),
        )
        self.assertEqual(reply_response.status_code, 201)

        like_response = self.client.post(
            f"/api/v1/posts/{self.post_id}/like",
            headers=self.auth_headers("company"),
        )
        self.assertEqual(like_response.status_code, 200)
        self.assertTrue(like_response.get_json()["data"]["liked"])

        forbidden_delete = self.client.delete(
            f"/api/v1/posts/{self.post_id}",
            headers=self.auth_headers("company"),
        )
        self.assertEqual(forbidden_delete.status_code, 403)

        owner_delete = self.client.delete(
            f"/api/v1/posts/{self.post_id}",
            headers=self.auth_headers("student"),
        )
        self.assertEqual(owner_delete.status_code, 200)

    def test_alumni_management_requires_admin(self):
        forbidden = self.client.post(
            "/api/v1/alumni",
            json={"name": "王同学", "company": "腾讯"},
            headers=self.auth_headers("student"),
        )
        self.assertEqual(forbidden.status_code, 403)

        created = self.client.post(
            "/api/v1/alumni",
            json={
                "name": "王同学",
                "student_id": "20209999",
                "major": "计算机科学与技术",
                "graduation_year": "2024",
                "company": "腾讯",
                "position": "后端工程师",
                "location": "深圳",
                "salary_range": "30-40万/年",
                "description": "多刷项目。",
            },
            headers=self.auth_headers("admin", "admin123"),
        )
        self.assertEqual(created.status_code, 201, created.get_json())
        alumni_id = created.get_json()["data"]["alumni"]["id"]

        updated = self.client.put(
            f"/api/v1/alumni/{alumni_id}",
            json={"company": "腾讯科技"},
            headers=self.auth_headers("admin", "admin123"),
        )
        self.assertEqual(updated.status_code, 200)
        self.assertEqual(updated.get_json()["data"]["alumni"]["company"], "腾讯科技")

        deleted = self.client.delete(
            f"/api/v1/alumni/{alumni_id}",
            headers=self.auth_headers("admin", "admin123"),
        )
        self.assertEqual(deleted.status_code, 200)


if __name__ == "__main__":
    unittest.main()
