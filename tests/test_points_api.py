import unittest
from datetime import date

from config import Config, config


class TestingConfig(Config):
    TESTING = True
    WTF_CSRF_ENABLED = False
    SQLALCHEMY_DATABASE_URI = "sqlite:///:memory:"


config["testing"] = TestingConfig

from app import create_app, db  # noqa: E402
from app.models import PointsAccount, PointsOrder, PointsProduct, PointsTransaction, User  # noqa: E402


class PointsApiTestCase(unittest.TestCase):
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
            db.session.add(self.student)
            db.session.commit()
            self.student_id = self.student.id

    def tearDown(self):
        with self.app.app_context():
            db.session.remove()
            db.drop_all()

    def login(self, username="student", password="123456"):
        response = self.client.post(
            "/api/v1/auth/login",
            json={"username": username, "password": password},
        )
        self.assertEqual(response.status_code, 200, response.get_json())
        return response.get_json()["data"]["token"]

    def auth_headers(self):
        return {"Authorization": f"Bearer {self.login()}"}

    def test_login_keeps_points_account_at_zero(self):
        token = self.login()
        response = self.client.get(
            "/api/v1/points/me",
            headers={"Authorization": f"Bearer {token}"},
        )

        self.assertEqual(response.status_code, 200)
        account = response.get_json()["data"]["account"]
        self.assertEqual(account["balance"], 0)
        self.assertEqual(account["login_streak"], 0)

        self.login()
        response = self.client.get(
            "/api/v1/points/me",
            headers={"Authorization": f"Bearer {token}"},
        )

        account = response.get_json()["data"]["account"]
        self.assertEqual(account["balance"], 0)
        self.assertEqual(account["total_earned"], 0)

        with self.app.app_context():
            transactions = PointsTransaction.query.filter_by(
                user_id=self.student_id,
                action="daily_login",
            ).all()
            self.assertEqual(len(transactions), 0)

    def test_points_products_are_seeded_with_empty_images(self):
        response = self.client.get(
            "/api/v1/points/products",
            headers=self.auth_headers(),
        )

        self.assertEqual(response.status_code, 200)
        products = response.get_json()["data"]["products"]
        self.assertGreaterEqual(len(products), 8)
        self.assertTrue(all(product["image_url"] == "" for product in products))

    def test_redeem_fails_when_points_are_insufficient(self):
        response = self.client.get(
            "/api/v1/points/products",
            headers=self.auth_headers(),
        )
        product_id = response.get_json()["data"]["products"][-1]["id"]

        redeem_response = self.client.post(
            f"/api/v1/points/products/{product_id}/redeem",
            json={},
            headers=self.auth_headers(),
        )

        self.assertEqual(redeem_response.status_code, 400)
        self.assertIn("insufficient", redeem_response.get_json()["error"]["details"]["reason"])

    def test_redeem_product_deducts_points_and_creates_order(self):
        with self.app.app_context():
            product = PointsProduct(
                name="Test Coupon",
                description="For points API tests",
                points_price=80,
                stock=5,
                category="service",
                image_url="",
                is_active=True,
            )
            db.session.add(product)
            db.session.flush()
            account = PointsAccount(
                user_id=self.student_id,
                balance=200,
                total_earned=200,
                login_streak=1,
                last_login_reward_date=date.today(),
            )
            db.session.add(account)
            db.session.commit()
            product_id = product.id

        response = self.client.post(
            f"/api/v1/points/products/{product_id}/redeem",
            json={"receiver_name": "Student", "receiver_phone": "13800000000"},
            headers=self.auth_headers(),
        )

        self.assertEqual(response.status_code, 201, response.get_json())
        payload = response.get_json()["data"]
        self.assertEqual(payload["account"]["balance"], 120)
        self.assertEqual(payload["order"]["points_spent"], 80)
        self.assertEqual(payload["order"]["status"], "pending")

        with self.app.app_context():
            product = PointsProduct.query.get(product_id)
            order = PointsOrder.query.filter_by(user_id=self.student_id, product_id=product_id).first()
            spend = PointsTransaction.query.filter_by(
                user_id=self.student_id,
                action="redeem_product",
            ).first()

            self.assertEqual(product.stock, 4)
            self.assertIsNotNone(order)
            self.assertIsNotNone(spend)
            self.assertEqual(spend.points, -80)
            self.assertEqual(spend.balance_after, 120)


if __name__ == "__main__":
    unittest.main()
