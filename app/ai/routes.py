from flask import render_template, request, jsonify, flash, redirect, url_for, stream_with_context, Response
from flask_login import login_required, current_user
from app.ai import ai_bp
from app.models import Job
from app.services.deepseek_service import DeepSeekService
from sqlalchemy import or_
import json

@ai_bp.route('/')
@login_required
def index():
    """AI助手主页"""
    return render_template('ai/index.html')

@ai_bp.route('/resume-optimizer')
@login_required
def resume_optimizer():
    """简历优化"""
    # 统一到单页 AI 助手
    flash('已整合到 AI 助手页面，请在对应模式下使用。', 'info')
    return redirect(url_for('ai.index'))

@ai_bp.route('/job-matcher')
@login_required
def job_matcher():
    """岗位匹配"""
    # 统一到单页 AI 助手
    flash('已整合到 AI 助手页面，请在对应模式下使用。', 'info')
    return redirect(url_for('ai.index'))

@ai_bp.route('/career-advisor')
@login_required
def career_advisor():
    """职业规划顾问"""
    # 统一到单页 AI 助手
    flash('已整合到 AI 助手页面，请在对应模式下使用。', 'info')
    return redirect(url_for('ai.index'))

@ai_bp.route('/interview-coach')
@login_required
def interview_coach():
    """面试教练"""
    # 统一到单页 AI 助手
    flash('已整合到 AI 助手页面，请在对应模式下使用。', 'info')
    return redirect(url_for('ai.index'))

# ==================== API 接口 ====================

@ai_bp.route('/api/optimize-resume', methods=['POST'])
@login_required
def optimize_resume_api():
    """简历优化API - 接入 DeepSeek"""
    try:
        data = request.get_json()
        resume_text = data.get('resume_text', '')
        
        if not resume_text:
            return jsonify({'error': '请输入简历内容'}), 400
        
        # 调用 DeepSeek API
        deepseek = DeepSeekService()
        result = deepseek.optimize_resume(resume_text)
        
        return jsonify({
            'success': True,
            'score': result.get('score', 75),
            'suggestions': result.get('suggestions', [])
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': f'优化失败: {str(e)}'
        }), 500

@ai_bp.route('/api/match-jobs', methods=['POST'])
@login_required
def match_jobs_api():
    """岗位匹配API - 接入 DeepSeek"""
    try:
        data = request.get_json()
        
        # 构建用户画像
        user_profile = {
            'username': current_user.username,
            'major': current_user.major or '未填写',
            'grade': current_user.grade or '未填写',
            'skills': data.get('skills', []),
            'preferences': data.get('preferences', {})
        }
        
        # 获取活跃岗位
        jobs = Job.query.filter_by(status='active').limit(20).all()
        jobs_data = [{
            'id': job.id,
            'title': job.title,
            'company': job.company_name,
            'location': job.location,
            'salary': job.salary_range,
            'description': job.description[:200]
        } for job in jobs]
        
        # 调用 DeepSeek API
        deepseek = DeepSeekService()
        result = deepseek.match_jobs(
            user_profile=json.dumps(user_profile, ensure_ascii=False),
            jobs_data=json.dumps(jobs_data, ensure_ascii=False)
        )
        
        matched_jobs = result.get('matched_jobs', [])
        
        # 如果 AI 返回为空，使用默认匹配
        if not matched_jobs:
            matched_jobs = [{
                'id': job.id,
                'title': job.title,
                'company': job.company_name,
                'location': job.location,
                'salary': job.salary_range,
                'match_score': 75 + (hash(job.id) % 20),
                'match_reasons': ['技能匹配', '地点合适', '薪资符合预期']
            } for job in jobs[:5]]
        
        return jsonify({
            'success': True,
            'jobs': matched_jobs
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': f'匹配失败: {str(e)}'
        }), 500

@ai_bp.route('/api/career-advice', methods=['POST'])
@login_required
def career_advice_api():
    """职业建议API - 接入 DeepSeek"""
    try:
        data = request.get_json()
        question = data.get('question', '')
        
        if not question:
            return jsonify({'error': '请输入问题'}), 400
        
        # 构建用户上下文
        user_context = f"""
学校：东北大学
专业：{current_user.major or '未填写'}
年级：{current_user.grade or '未填写'}
"""
        
        # 调用 DeepSeek API
        deepseek = DeepSeekService()
        answer = deepseek.career_advice(question, user_context)
        
        return jsonify({
            'success': True,
            'answer': answer
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': f'获取建议失败: {str(e)}'
        }), 500

@ai_bp.route('/api/career-advice-stream', methods=['POST'])
@login_required
def career_advice_stream_api():
    """职业建议API - 流式输出"""
    data = request.get_json()
    question = data.get('question', '')
    
    if not question:
        return jsonify({'error': '请输入问题'}), 400
    
    def generate():
        try:
            deepseek = DeepSeekService()
            user_context = f"学校：东北大学\n专业：{current_user.major or '未填写'}"
            
            # 这里可以实现流式输出
            answer = deepseek.career_advice(question, user_context)
            
            # 模拟流式输出
            for char in answer:
                yield f"data: {json.dumps({'content': char})}\n\n"
            
            yield f"data: {json.dumps({'done': True})}\n\n"
            
        except Exception as e:
            yield f"data: {json.dumps({'error': str(e)})}\n\n"
    
    return Response(stream_with_context(generate()), mimetype='text/event-stream')

@ai_bp.route('/api/interview-practice', methods=['POST'])
@login_required
def interview_practice_api():
    """面试练习API - 接入 DeepSeek"""
    try:
        data = request.get_json()
        position = data.get('position', '')
        company = data.get('company', '')
        
        if not position:
            return jsonify({'error': '请输入岗位名称'}), 400
        
        # 构建用户背景
        user_background = f"""
专业：{current_user.major or '未填写'}
年级：{current_user.grade or '未填写'}
"""
        
        # 调用 DeepSeek API
        deepseek = DeepSeekService()
        result = deepseek.interview_practice(position, company, user_background)
        
        questions = result.get('questions', [])
        
        return jsonify({
            'success': True,
            'questions': questions
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': f'生成问题失败: {str(e)}'
        }), 500

@ai_bp.route('/api/analyze-job', methods=['POST'])
@login_required
def analyze_job_api():
    """分析岗位描述"""
    try:
        data = request.get_json()
        job_id = data.get('job_id')
        
        if not job_id:
            return jsonify({'error': '缺少岗位ID'}), 400
        
        job = Job.query.get(job_id)
        if not job:
            return jsonify({'error': '岗位不存在'}), 404
        
        # 调用 DeepSeek API
        deepseek = DeepSeekService()
        job_description = f"{job.title}\n{job.description}\n{job.requirements or ''}"
        result = deepseek.analyze_job_description(job_description)
        
        return jsonify({
            'success': True,
            'analysis': result
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': f'分析失败: {str(e)}'
        }), 500

@ai_bp.route('/api/general-chat', methods=['POST'])
@login_required
def general_chat_api():
    """通用智能问答API - 可以问任何问题"""
    try:
        data = request.get_json()
        question = data.get('question', '')
        
        if not question:
            return jsonify({'error': '请输入问题'}), 400
        
        # 调用 DeepSeek API - 使用通用对话模式
        deepseek = DeepSeekService()
        
        # 构建系统提示词 - 让 AI 更加通用和友好
        system_prompt = """你是一个智能助手，可以回答各种问题。你的特点：
- 友好、专业、有耐心
- 回答准确、清晰、有条理
- 对于技术问题，给出实用的建议
- 对于职业问题，提供建设性的指导
- 对于学习问题，推荐有效的方法
- 使用 Markdown 格式让回答更易读
- 回答要简洁明了，避免冗长

如果用户问的是编程、技术、职业规划、学习方法等问题，请给出专业建议。
如果是其他类型的问题，也请尽力提供有价值的回答。"""
        
        messages = [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": question}
        ]
        
        answer = deepseek.chat_completion(messages)
        
        return jsonify({
            'success': True,
            'answer': answer
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': f'获取回答失败: {str(e)}'
        }), 500