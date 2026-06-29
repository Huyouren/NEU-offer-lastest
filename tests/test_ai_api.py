import unittest
from unittest.mock import patch

from config import Config, config


class TestingConfig(Config):
    TESTING = True
    WTF_CSRF_ENABLED = False
    SQLALCHEMY_DATABASE_URI = "sqlite:///:memory:"
    DEEPSEEK_API_KEY = ""
    OPENAI_API_KEY = ""
    AI_API_KEY = ""
    AI_API_BASE = "https://api.deepseek.com"
    AI_MODEL = "deepseek-v4-flash"


config["testing"] = TestingConfig

from app import create_app, db  # noqa: E402
from app.models import User  # noqa: E402


class AiApiTestCase(unittest.TestCase):
    def setUp(self):
        env_patcher = patch.dict(
            "os.environ",
            {
                "DEEPSEEK_API_KEY": "",
                "OPENAI_API_KEY": "",
                "AI_API_KEY": "",
                "AI_API_BASE": "https://api.deepseek.com",
                "AI_MODEL": "deepseek-v4-flash",
            },
            clear=False,
        )
        env_patcher.start()
        self.addCleanup(env_patcher.stop)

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
            db.session.add(self.student)
            db.session.commit()

    def tearDown(self):
        with self.app.app_context():
            db.session.remove()
            db.drop_all()

    def login(self):
        response = self.client.post(
            "/api/v1/auth/login",
            json={"username": "student", "password": "123456"},
        )
        self.assertEqual(response.status_code, 200, response.get_json())
        return response.get_json()["data"]["token"]

    def test_ai_status_uses_deepseek_defaults_without_api_key(self):
        response = self.client.get(
            "/api/v1/ai/status",
            headers={"Authorization": f"Bearer {self.login()}"},
        )

        self.assertEqual(response.status_code, 200, response.get_json())
        payload = response.get_json()["data"]
        self.assertEqual(payload["provider"], "DeepSeek")
        self.assertEqual(payload["api_base"], "https://api.deepseek.com")
        self.assertEqual(payload["model"], "deepseek-v4-flash")
        self.assertFalse(payload["has_api_key"])

    def test_ai_chat_reports_missing_key_before_calling_provider(self):
        response = self.client.post(
            "/api/v1/ai/chat",
            headers={"Authorization": f"Bearer {self.login()}"},
            json={"prompt": "给我三条简历建议"},
        )

        self.assertEqual(response.status_code, 502)
        self.assertIn("API Key", response.get_json()["message"])


if __name__ == "__main__":
    unittest.main()
