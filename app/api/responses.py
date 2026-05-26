from flask import jsonify


def success(data=None, message="操作成功", status=200):
    return jsonify({"data": data, "message": message, "error": None}), status


def error(message="请求失败", status=400, details=None):
    payload = {"data": None, "message": message, "error": {"status": status}}
    if details:
        payload["error"]["details"] = details
    return jsonify(payload), status
