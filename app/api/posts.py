from flask import request

from app import db
from app.api import api_bp
from app.api.auth_utils import current_api_user, token_required
from app.api.responses import error, success
from app.api.serializers import serialize_post, serialize_reply
from app.models import Post, PostLike, Reply


@api_bp.route("/posts", methods=["GET"])
def list_posts():
    page = max(request.args.get("page", 1, type=int), 1)
    per_page = min(max(request.args.get("per_page", 10, type=int), 1), 50)
    category = (request.args.get("category") or "").strip()
    keyword = (request.args.get("keyword") or "").strip()
    query = Post.query.filter_by(status="active")

    if category and category != "all":
        query = query.filter_by(category=category)
    if keyword:
        query = query.filter(db.or_(Post.title.contains(keyword), Post.content.contains(keyword), Post.tags.contains(keyword)))

    pagination = query.order_by(Post.is_pinned.desc(), Post.created_at.desc()).paginate(
        page=page,
        per_page=per_page,
        error_out=False,
    )
    user = current_api_user()
    return success(
        {
            "posts": [serialize_post(post, current_user=user) for post in pagination.items],
            "pagination": {
                "page": page,
                "per_page": per_page,
                "total": pagination.total,
                "pages": pagination.pages,
            },
        },
        "帖子列表获取成功",
    )


@api_bp.route("/posts", methods=["POST"])
@token_required
def create_post():
    user = current_api_user()
    data = request.get_json(silent=True) or {}
    title = (data.get("title") or "").strip()
    content = (data.get("content") or "").strip()
    if len(title) < 5:
        return error("标题至少 5 个字符", 400)
    if len(content) < 10:
        return error("内容至少 10 个字符", 400)

    post = Post(
        user_id=user.id,
        title=title,
        content=content,
        category=data.get("category") or "general",
        tags=(data.get("tags") or "").strip(),
        is_anonymous=bool(data.get("is_anonymous")),
    )
    db.session.add(post)
    db.session.commit()
    return success({"post": serialize_post(post, current_user=user, detail=True)}, "发布成功", 201)


@api_bp.route("/posts/<int:post_id>", methods=["GET"])
def post_detail(post_id):
    post = Post.query.get_or_404(post_id)
    post.view_count += 1
    db.session.commit()
    return success({"post": serialize_post(post, current_user=current_api_user(), detail=True)}, "帖子详情获取成功")


@api_bp.route("/posts/<int:post_id>/replies", methods=["POST"])
@token_required
def create_reply(post_id):
    user = current_api_user()
    Post.query.get_or_404(post_id)
    data = request.get_json(silent=True) or {}
    content = (data.get("content") or "").strip()
    if len(content) < 2:
        return error("回复内容至少 2 个字符", 400)

    reply = Reply(
        post_id=post_id,
        user_id=user.id,
        parent_id=data.get("parent_id"),
        content=content,
        is_anonymous=bool(data.get("is_anonymous")),
    )
    db.session.add(reply)
    db.session.commit()
    return success({"reply": serialize_reply(reply)}, "回复成功", 201)


@api_bp.route("/posts/<int:post_id>/like", methods=["POST"])
@token_required
def like_post(post_id):
    user = current_api_user()
    post = Post.query.get_or_404(post_id)
    existing = PostLike.query.filter_by(user_id=user.id, post_id=post.id).first()

    if existing:
        db.session.delete(existing)
        post.like_count = max(0, post.like_count - 1)
        liked = False
    else:
        db.session.add(PostLike(user_id=user.id, post_id=post.id))
        post.like_count += 1
        liked = True
    db.session.commit()
    return success({"liked": liked, "like_count": post.like_count}, "点赞状态已更新")


@api_bp.route("/posts/<int:post_id>", methods=["DELETE"])
@token_required
def delete_post(post_id):
    user = current_api_user()
    post = Post.query.get_or_404(post_id)
    if post.user_id != user.id and user.role != "admin":
        return error("无权删除此帖子", 403)
    post.status = "deleted"
    db.session.commit()
    return success({"id": post.id}, "删除成功")


@api_bp.route("/replies/<int:reply_id>", methods=["DELETE"])
@token_required
def delete_reply(reply_id):
    user = current_api_user()
    reply = Reply.query.get_or_404(reply_id)
    if reply.user_id != user.id and user.role != "admin":
        return error("无权删除此回复", 403)
    reply.status = "deleted"
    db.session.commit()
    return success({"id": reply.id}, "删除成功")
