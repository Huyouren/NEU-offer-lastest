from flask import request

from app import db
from app.api import api_bp
from app.api.auth_utils import current_api_user, token_required
from app.api.responses import error, success
from app.api.serializers import (
    serialize_points_account,
    serialize_points_order,
    serialize_points_product,
    serialize_points_transaction,
)
from app.models import PointsOrder, PointsProduct, PointsTransaction
from app.services.points_service import (
    award_daily_login_points,
    get_or_create_points_account,
    redeem_product,
    seed_default_points_products,
)


@api_bp.route("/points/me", methods=["GET"])
@token_required
def points_me():
    user = current_api_user()
    account = get_or_create_points_account(user)
    db.session.commit()
    return success({"account": serialize_points_account(account)}, "积分账户获取成功")


@api_bp.route("/points/checkin", methods=["POST"])
@token_required
def points_checkin():
    user = current_api_user()
    account, reward = award_daily_login_points(user)
    db.session.commit()
    return success(
        {
            "account": serialize_points_account(account),
            "reward": reward,
        },
        "签到状态已更新",
    )


@api_bp.route("/points/transactions", methods=["GET"])
@token_required
def points_transactions():
    user = current_api_user()
    page = max(request.args.get("page", 1, type=int), 1)
    per_page = min(max(request.args.get("per_page", 20, type=int), 1), 50)
    pagination = (
        PointsTransaction.query.filter_by(user_id=user.id)
        .order_by(PointsTransaction.created_at.desc())
        .paginate(page=page, per_page=per_page, error_out=False)
    )
    return success(
        {
            "transactions": [serialize_points_transaction(item) for item in pagination.items],
            "pagination": {
                "page": page,
                "per_page": per_page,
                "total": pagination.total,
                "pages": pagination.pages,
            },
        },
        "积分流水获取成功",
    )


@api_bp.route("/points/products", methods=["GET"])
@token_required
def points_products():
    seed_default_points_products()
    category = (request.args.get("category") or "").strip()
    query = PointsProduct.query.filter_by(is_active=True)
    if category and category != "all":
        query = query.filter_by(category=category)
    products = query.order_by(PointsProduct.points_price.asc(), PointsProduct.id.asc()).all()
    return success(
        {"products": [serialize_points_product(product) for product in products]},
        "积分商品获取成功",
    )


@api_bp.route("/points/products/<int:product_id>/redeem", methods=["POST"])
@token_required
def points_redeem_product(product_id):
    user = current_api_user()
    product = PointsProduct.query.get_or_404(product_id)
    order, account, reason = redeem_product(user, product, request.get_json(silent=True) or {})
    if reason:
        message_map = {
            "product_unavailable": "商品暂不可兑换",
            "out_of_stock": "商品库存不足",
            "insufficient_points": "积分余额不足",
        }
        return error(message_map.get(reason, "兑换失败"), 400, {"reason": reason})

    return success(
        {
            "account": serialize_points_account(account),
            "order": serialize_points_order(order),
        },
        "兑换成功",
        201,
    )


@api_bp.route("/points/orders", methods=["GET"])
@token_required
def points_orders():
    user = current_api_user()
    orders = (
        PointsOrder.query.filter_by(user_id=user.id)
        .order_by(PointsOrder.created_at.desc())
        .all()
    )
    return success({"orders": [serialize_points_order(order) for order in orders]}, "兑换记录获取成功")
