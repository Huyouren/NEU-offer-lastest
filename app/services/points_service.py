from datetime import date, timedelta

from app import db
from app.models import PointsAccount, PointsOrder, PointsProduct, PointsTransaction


DAILY_LOGIN_POINTS = 10
STREAK_BONUSES = {
    3: 10,
    7: 30,
    30: 150,
}

DEFAULT_PRODUCTS = [
    {
        "name": "NEU 明信片套装",
        "description": "东北大学主题明信片，适合作为纪念和活动礼品。",
        "points_price": 80,
        "stock": 120,
        "category": "campus",
    },
    {
        "name": "NEU 徽章",
        "description": "校徽灵感纪念徽章，后续可替换为真实商品图片。",
        "points_price": 120,
        "stock": 100,
        "category": "campus",
    },
    {
        "name": "NEU 笔记本",
        "description": "校园风学习笔记本，适合记录求职计划。",
        "points_price": 180,
        "stock": 80,
        "category": "campus",
    },
    {
        "name": "简历优化券",
        "description": "兑换后可用于一次简历结构与表达优化服务。",
        "points_price": 200,
        "stock": 50,
        "category": "service",
    },
    {
        "name": "NEU 帆布袋",
        "description": "东北大学主题帆布袋，适合日常通勤使用。",
        "points_price": 300,
        "stock": 60,
        "category": "campus",
    },
    {
        "name": "模拟面试券",
        "description": "兑换后可预约一次模拟面试与反馈服务。",
        "points_price": 500,
        "stock": 30,
        "category": "service",
    },
    {
        "name": "NEU 定制水杯",
        "description": "校园纪念水杯，图片素材待后续上传后接入。",
        "points_price": 500,
        "stock": 40,
        "category": "campus",
    },
    {
        "name": "NEU 卫衣",
        "description": "东北大学主题卫衣，作为高积分兑换奖励。",
        "points_price": 1200,
        "stock": 20,
        "category": "campus",
    },
]


def get_or_create_points_account(user):
    account = PointsAccount.query.filter_by(user_id=user.id).first()
    if account:
        return account

    account = PointsAccount(user_id=user.id)
    db.session.add(account)
    db.session.flush()
    return account


def create_points_transaction(user, action, points, balance_after, description):
    transaction = PointsTransaction(
        user_id=user.id,
        type="earn" if points > 0 else "spend",
        action=action,
        points=points,
        balance_after=balance_after,
        description=description,
    )
    db.session.add(transaction)
    return transaction


def award_points(user, action, points, description):
    account = get_or_create_points_account(user)
    account.balance += points
    account.total_earned += points
    create_points_transaction(user, action, points, account.balance, description)
    return account


def award_daily_login_points(user, today=None):
    today = today or date.today()
    account = get_or_create_points_account(user)

    if account.last_login_reward_date == today:
        return account, {
            "awarded": False,
            "points": 0,
            "base_points": 0,
            "bonus_points": 0,
            "login_streak": account.login_streak,
            "reason": "already_awarded_today",
        }

    if account.last_login_reward_date == today - timedelta(days=1):
        account.login_streak += 1
    else:
        account.login_streak = 1

    bonus = STREAK_BONUSES.get(account.login_streak, 0)
    points = DAILY_LOGIN_POINTS + bonus
    account.balance += points
    account.total_earned += points
    account.last_login_reward_date = today

    if bonus:
        description = f"每日登录奖励 + 连续 {account.login_streak} 天奖励"
    else:
        description = "每日登录奖励"

    create_points_transaction(user, "daily_login", points, account.balance, description)
    return account, {
        "awarded": True,
        "points": points,
        "base_points": DAILY_LOGIN_POINTS,
        "bonus_points": bonus,
        "login_streak": account.login_streak,
        "reason": "daily_login_awarded",
    }


def seed_default_points_products():
    created = []
    for product_data in DEFAULT_PRODUCTS:
        product = PointsProduct.query.filter_by(name=product_data["name"]).first()
        if product:
            continue

        product = PointsProduct(
            name=product_data["name"],
            description=product_data["description"],
            points_price=product_data["points_price"],
            stock=product_data["stock"],
            category=product_data["category"],
            image_url="",
            is_active=True,
        )
        db.session.add(product)
        created.append(product)

    if created:
        db.session.commit()
    return created


def redeem_product(user, product, receiver_data=None):
    receiver_data = receiver_data or {}
    account = get_or_create_points_account(user)

    if not product or not product.is_active:
        return None, account, "product_unavailable"
    if product.stock <= 0:
        return None, account, "out_of_stock"
    if account.balance < product.points_price:
        return None, account, "insufficient_points"

    account.balance -= product.points_price
    account.total_spent += product.points_price
    product.stock -= 1

    order = PointsOrder(
        user_id=user.id,
        product_id=product.id,
        points_spent=product.points_price,
        status="pending",
        receiver_name=(receiver_data.get("receiver_name") or "").strip(),
        receiver_phone=(receiver_data.get("receiver_phone") or "").strip(),
        shipping_address=(receiver_data.get("shipping_address") or "").strip(),
        notes=(receiver_data.get("notes") or "").strip(),
    )
    db.session.add(order)
    create_points_transaction(
        user,
        "redeem_product",
        -product.points_price,
        account.balance,
        f"兑换商品：{product.name}",
    )
    db.session.commit()
    return order, account, None
