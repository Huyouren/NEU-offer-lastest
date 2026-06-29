from app.models import PostLike, Reply


def iso(dt):
    return dt.strftime("%Y-%m-%d %H:%M:%S") if dt else None


def serialize_user(user):
    return {
        "id": user.id,
        "username": user.username,
        "email": user.email,
        "role": user.role,
        "real_name": user.real_name,
        "student_id": user.student_id,
        "major": user.major,
        "grade": user.grade,
        "company_name": user.company_name,
        "company_description": user.company_description,
        "is_verified": user.is_verified,
        "created_at": iso(user.created_at),
    }


def serialize_job(job, include_counts=True):
    data = {
        "id": job.id,
        "title": job.title,
        "company_name": job.company_name,
        "job_type": job.job_type,
        "location": job.location,
        "salary_range": job.salary_range,
        "description": job.description,
        "requirements": job.requirements,
        "status": job.status,
        "publisher_id": job.publisher_id,
        "publisher": job.publisher.username if job.publisher else None,
        "created_at": iso(job.created_at),
        "updated_at": iso(job.updated_at),
    }
    if include_counts:
        data["application_count"] = job.applications.count()
    return data


def serialize_application(application):
    return {
        "id": application.id,
        "job_id": application.job_id,
        "user_id": application.user_id,
        "status": application.status,
        "cover_letter": application.cover_letter,
        "created_at": iso(application.created_at),
        "updated_at": iso(application.updated_at),
        "job": serialize_job(application.job, include_counts=False) if application.job else None,
        "applicant": serialize_user(application.applicant) if application.applicant else None,
    }


def serialize_reply(reply):
    return {
        "id": reply.id,
        "post_id": reply.post_id,
        "user_id": reply.user_id,
        "parent_id": reply.parent_id,
        "content": reply.content,
        "author": "匿名用户" if reply.is_anonymous else reply.author.username,
        "is_anonymous": reply.is_anonymous,
        "like_count": reply.like_count,
        "created_at": iso(reply.created_at),
        "children": [serialize_reply(child) for child in reply.children.filter_by(status="active").all()],
    }


def serialize_post(post, current_user=None, detail=False):
    content = post.content
    if not detail and len(content) > 200:
        content = content[:200] + "..."
    data = {
        "id": post.id,
        "user_id": post.user_id,
        "title": post.title,
        "content": content,
        "category": post.category,
        "tags": post.tags,
        "author": "匿名用户" if post.is_anonymous else post.author.username,
        "is_anonymous": post.is_anonymous,
        "view_count": post.view_count,
        "like_count": post.like_count,
        "reply_count": post.replies.filter_by(status="active").count(),
        "is_pinned": post.is_pinned,
        "is_featured": post.is_featured,
        "created_at": iso(post.created_at),
        "liked": False,
    }
    if current_user:
        data["liked"] = PostLike.query.filter_by(user_id=current_user.id, post_id=post.id).first() is not None
    if detail:
        replies = post.replies.filter_by(status="active", parent_id=None).order_by(Reply.created_at.desc()).all()
        data["replies"] = [serialize_reply(reply) for reply in replies]
    return data


def serialize_alumni(record):
    return {
        "id": record.id,
        "name": record.name,
        "student_id": record.student_id,
        "major": record.major,
        "graduation_year": record.graduation_year,
        "company": record.company,
        "position": record.position,
        "location": record.location,
        "salary_range": record.salary_range,
        "description": record.description,
        "created_at": iso(record.created_at),
        "updated_at": iso(record.updated_at),
    }


def serialize_points_account(account):
    return {
        "id": account.id,
        "user_id": account.user_id,
        "balance": account.balance,
        "total_earned": account.total_earned,
        "total_spent": account.total_spent,
        "login_streak": account.login_streak,
        "last_login_reward_date": account.last_login_reward_date.isoformat() if account.last_login_reward_date else None,
        "created_at": iso(account.created_at),
        "updated_at": iso(account.updated_at),
    }


def serialize_points_transaction(transaction):
    return {
        "id": transaction.id,
        "user_id": transaction.user_id,
        "type": transaction.type,
        "action": transaction.action,
        "points": transaction.points,
        "balance_after": transaction.balance_after,
        "description": transaction.description,
        "created_at": iso(transaction.created_at),
    }


def serialize_points_product(product):
    return {
        "id": product.id,
        "name": product.name,
        "description": product.description,
        "points_price": product.points_price,
        "stock": product.stock,
        "image_url": product.image_url or "",
        "category": product.category,
        "is_active": product.is_active,
        "created_at": iso(product.created_at),
        "updated_at": iso(product.updated_at),
    }


def serialize_points_order(order):
    return {
        "id": order.id,
        "user_id": order.user_id,
        "product_id": order.product_id,
        "points_spent": order.points_spent,
        "status": order.status,
        "receiver_name": order.receiver_name,
        "receiver_phone": order.receiver_phone,
        "shipping_address": order.shipping_address,
        "notes": order.notes,
        "redeemed_at": iso(order.redeemed_at),
        "created_at": iso(order.created_at),
        "updated_at": iso(order.updated_at),
        "product": serialize_points_product(order.product) if order.product else None,
    }
