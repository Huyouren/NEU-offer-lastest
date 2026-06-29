import unittest

from config import Config, config


class TestingConfig(Config):
    TESTING = True
    WTF_CSRF_ENABLED = False
    SQLALCHEMY_DATABASE_URI = "sqlite:///:memory:"


config["testing"] = TestingConfig

from app import create_app, db  # noqa: E402
from app.models import Application, Job, User  # noqa: E402
from app.services.company_demo_seed import ensure_company_console_demo_data  # noqa: E402


class CompanyDemoSeedTestCase(unittest.TestCase):
    def setUp(self):
        self.app = create_app("testing")

        with self.app.app_context():
            db.drop_all()
            db.create_all()

            self.company = User(
                username="huawei",
                email="hr@huawei.com",
                role="company",
                company_name="华为技术有限公司",
                is_verified=True,
            )
            self.company.set_password("123456")
            self.students = []
            for index, name in enumerate(["张三", "李四", "王五"], start=1):
                student = User(
                    username=f"student{index}",
                    email=f"student{index}@neu.edu.cn",
                    role="student",
                    real_name=name,
                    student_id=f"2024100{index}",
                    is_verified=True,
                )
                student.set_password("123456")
                self.students.append(student)

            db.session.add(self.company)
            db.session.add_all(self.students)
            db.session.commit()
            self.company_id = self.company.id
            self.student_ids = [student.id for student in self.students]

    def tearDown(self):
        with self.app.app_context():
            db.session.remove()
            db.drop_all()

    def test_company_console_demo_data_is_non_empty_and_idempotent(self):
        with self.app.app_context():
            company = User.query.get(self.company_id)
            students = [User.query.get(student_id) for student_id in self.student_ids]
            ensure_company_console_demo_data(company, students)
            ensure_company_console_demo_data(company, students)

            jobs = Job.query.filter_by(publisher_id=self.company_id).all()
            applications = Application.query.join(Job).filter(Job.publisher_id == self.company_id).all()

            self.assertEqual(len(jobs), 4)
            self.assertEqual(len(applications), 5)
            self.assertEqual(Job.query.filter_by(publisher_id=self.company_id, status="active").count(), 3)
            self.assertEqual(Application.query.filter_by(status="accepted").count(), 1)


if __name__ == "__main__":
    unittest.main()
