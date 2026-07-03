import os
import json
import tempfile
import subprocess
import threading
import uuid
import re
from datetime import datetime, date, timedelta
from functools import wraps

from flask import Flask, request, jsonify, send_from_directory, send_file
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
from google.oauth2 import id_token
from google.auth.transport import requests as google_requests
import requests as py_requests
import imageio_ffmpeg

# Credentials are loaded from environment variables (set on Render/local .env).
# Fall back to placeholder strings so Demo Mode still works locally.
GOOGLE_CLIENT_ID = os.environ.get("GOOGLE_CLIENT_ID", "YOUR_GOOGLE_CLIENT_ID")

# Set PAYPAL_MODE=live for production, leave unset or set to sandbox for testing
PAYPAL_MODE      = os.environ.get("PAYPAL_MODE", "sandbox")
PAYPAL_CLIENT_ID = os.environ.get("PAYPAL_CLIENT_ID", "YOUR_PAYPAL_CLIENT_ID")
PAYPAL_SECRET    = os.environ.get("PAYPAL_SECRET",    "YOUR_PAYPAL_SECRET")
PAYPAL_API_BASE  = (
    "https://api-m.paypal.com"
    if PAYPAL_MODE == "live"
    else "https://api-m.sandbox.paypal.com"
)

# Serve the built React app from the 'dist' folder
DIST_DIR = os.path.join(os.path.dirname(__file__), 'dist')

app = Flask(__name__, static_folder=DIST_DIR, static_url_path='')
CORS(app)

# Database Configuration
basedir = os.path.abspath(os.path.dirname(__file__))
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///' + os.path.join(basedir, 'users.db')
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
db = SQLAlchemy(app)

# ─── Database Models ────────────────────────────────────────────────────────

class User(db.Model):
    id = db.Column(db.String(120), primary_key=True)
    email = db.Column(db.String(120), unique=True, nullable=False)
    name = db.Column(db.String(120), nullable=True)
    picture = db.Column(db.String(500), nullable=True)
    
    videos_processed_today = db.Column(db.Integer, default=0)
    last_processed_date = db.Column(db.Date, nullable=True)
    
    subscription_tier = db.Column(db.String(20), default='free') # 'free', 'basic', 'pro'
    subscription_expiry = db.Column(db.DateTime, nullable=True)

with app.app_context():
    db.create_all()

# ─── Auth & Utility ─────────────────────────────────────────────────────────

def token_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        auth_header = request.headers.get('Authorization')
        if not auth_header or not auth_header.startswith('Bearer '):
            return jsonify({"error": "Missing or invalid authorization header"}), 401
        
        token = auth_header.split(" ")[1]
        try:
            # Skip verification if Client ID is not set (for testing without full setup)
            if GOOGLE_CLIENT_ID == "YOUR_GOOGLE_CLIENT_ID":
                # Mock a user for demo purposes if no real Client ID is provided
                email = "demo@example.com"
                user = User.query.filter_by(email=email).first()
                if not user:
                    user = User(id="demo123", email=email, name="Demo User")
                    db.session.add(user)
                    db.session.commit()
            else:
                idinfo = id_token.verify_oauth2_token(token, google_requests.Request(), GOOGLE_CLIENT_ID)
                email = idinfo['email']
                user = User.query.filter_by(email=email).first()
                
            if not user:
                return jsonify({"error": "User not found in database"}), 404
            
            request.user = user
        except ValueError as e:
            return jsonify({"error": "Invalid token", "details": str(e)}), 401
            
        return f(*args, **kwargs)
    return decorated

def refresh_usage_limits(user):
    today = date.today()
    changed = False
    
    if user.last_processed_date != today:
        user.videos_processed_today = 0
        user.last_processed_date = today
        changed = True
        
    if user.subscription_expiry and user.subscription_expiry < datetime.now():
        user.subscription_tier = 'free'
        user.subscription_expiry = None
        changed = True
        
    if changed:
        db.session.commit()

# ─── Upscale Resolutions ────────────────────────────────────────────────────


# ─── Upscale Resolutions ────────────────────────────────────────────────────

UPSCALE_MAP = {
    '4k': (3840, 2160),
    '8k': (7680, 4320),
}

# ─── Global State for Jobs ──────────────────────────────────────────────────

JOBS = {}

def parse_time_to_seconds(time_str):
    """Parses 'HH:MM:SS.ms' to total seconds."""
    try:
        h, m, s = time_str.split(':')
        return int(h) * 3600 + int(m) * 60 + float(s)
    except:
        return 0

def process_video_task(task_id, temp_in, temp_out, filters, upscale, mode):
    JOBS[task_id]['status'] = 'processing'
    JOBS[task_id]['progress'] = 0

    ffmpeg_exe = imageio_ffmpeg.get_ffmpeg_exe()

    command = [
        ffmpeg_exe,
        '-y',
        '-i', temp_in
    ]

    if filters:
        filter_str = ','.join(filters)
        # Added -level 6.2 to allow 8K resolution in libx264
        # Added -pix_fmt yuv420p to ensure compatibility
        command.extend(['-vf', filter_str, '-c:v', 'libx264', '-level', '6.2', '-preset', 'ultrafast', '-crf', '18', '-pix_fmt', 'yuv420p'])
    else:
        command.extend(['-c:v', 'copy'])

    command.extend(['-c:a', 'copy', temp_out])
    
    print(f"[FFmpeg Task {task_id}] Running: {' '.join(command)}")

    try:
        # Start the process and pipe stderr (where ffmpeg writes its progress)
        # Using universal_newlines=True to get text strings directly
        # encoding='utf-8', errors='replace' to prevent crash on bad chars
        process = subprocess.Popen(
            command, 
            stdout=subprocess.PIPE, 
            stderr=subprocess.PIPE,
            universal_newlines=True,
            encoding='utf-8',
            errors='replace'
        )

        total_duration = 0
        last_few_lines = []

        # Read stderr line by line
        for line in process.stderr:
            print(f"[FFmpeg] {line.strip()}")
            last_few_lines.append(line.strip())
            if len(last_few_lines) > 20: # keep 20 lines to ensure we capture the real error
                last_few_lines.pop(0)

            # Look for duration
            if total_duration == 0 and "Duration:" in line:
                match = re.search(r"Duration:\s*(\d{2}:\d{2}:\d{2}\.\d+)", line)
                if match:
                    total_duration = parse_time_to_seconds(match.group(1))

            # Look for current time progress
            if "time=" in line and total_duration > 0:
                match = re.search(r"time=(\d{2}:\d{2}:\d{2}\.\d+)", line)
                if match:
                    current_time = parse_time_to_seconds(match.group(1))
                    progress = int((current_time / total_duration) * 100)
                    # Cap at 99% until it fully completes
                    progress = min(99, progress)
                    JOBS[task_id]['progress'] = progress

        process.wait()

        if process.returncode == 0:
            JOBS[task_id]['status'] = 'done'
            JOBS[task_id]['progress'] = 100
        else:
            JOBS[task_id]['status'] = 'error'
            # Find the actual error line, usually contains 'Error' or 'failed'
            # But we'll just join the last 15 lines which almost always contains the true libx264/filter error
            err_msg = 'FFmpeg processing failed. Trace: ' + ' | '.join(last_few_lines[-15:])
            JOBS[task_id]['error_msg'] = err_msg
            print(f"[FFmpeg Task {task_id}] Failed with return code {process.returncode}")
            print(f"Last output: {err_msg}")

    except Exception as e:
        print(f"[Task {task_id} ERROR] {e}")
        JOBS[task_id]['status'] = 'error'
        JOBS[task_id]['error_msg'] = str(e)


# ─── API ─────────────────────────────────────────────────────────────────────

@app.route('/remove-watermark', methods=['POST'])
@token_required
def remove_watermark():
    user = request.user
    refresh_usage_limits(user)
    
    # Check limits
    if user.subscription_tier == 'free' and user.videos_processed_today >= 2:
        return jsonify({"error": "Daily limit reached. Please upgrade to process more videos."}), 403
        
    upscale = request.form.get('upscale', 'none')
    
    if upscale == '8k' and user.subscription_tier != 'pro':
        return jsonify({"error": "8K upscale requires the Pro ($10) package."}), 403
    elif upscale == '4k' and user.subscription_tier == 'free':
        return jsonify({"error": "4K upscale requires the Basic ($6) package."}), 403
        
    # Increment usage limit
    user.videos_processed_today += 1
    user.last_processed_date = date.today()
    db.session.commit()

    if 'video' not in request.files:
        return jsonify({"error": "No video file provided"}), 400

    mode = request.form.get('mode', 'remove_watermark')
    rect_str = request.form.get('rect', '{}')
    
    try:
        rect = json.loads(rect_str) if rect_str else {}
    except json.JSONDecodeError:
        rect = {}

    upscale = request.form.get('upscale', 'none')

    x, y, w, h = 0, 0, 0, 0
    if mode in ['remove_watermark', 'both']:
        if not rect:
            return jsonify({"error": "No rect coordinates provided"}), 400
        x = int(rect.get('x', 0))
        y = int(rect.get('y', 0))
        w = int(rect.get('width', 0))
        h = int(rect.get('height', 0))

        if w <= 0 or h <= 0:
            return jsonify({"error": "Invalid dimensions"}), 400

    video_file = request.files['video']
    
    fd_in, temp_in = tempfile.mkstemp(suffix='.mp4')
    fd_out, temp_out = tempfile.mkstemp(suffix='.mp4')
    
    os.close(fd_in)
    video_file.save(temp_in)
    os.close(fd_out)

    # Fetch video dimensions to clamp delogo safely
    try:
        ffprobe_exe = imageio_ffmpeg.get_ffmpeg_exe().replace('ffmpeg', 'ffprobe')
        probe_cmd = [ffprobe_exe, '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'json', temp_in]
        probe_res = subprocess.run(probe_cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, universal_newlines=True)
        probe_info = json.loads(probe_res.stdout)
        iw = probe_info['streams'][0]['width']
        ih = probe_info['streams'][0]['height']
    except Exception as e:
        print(f"Warning: Failed to probe video dimensions: {e}")
        iw, ih = 99999, 99999 # fallback, won't clamp

    filters = []
    if mode in ['remove_watermark', 'both']:
        # Clamp coordinates to ensure delogo doesn't crash ffmpeg
        x_c = max(0, min(int(rect.get('x', 0)), iw - 2))
        y_c = max(0, min(int(rect.get('y', 0)), ih - 2))
        w_c = max(2, min(int(rect.get('width', 100)), iw - x_c))
        h_c = max(2, min(int(rect.get('height', 100)), ih - y_c))
        
        filters.append(f"delogo=x={x_c}:y={y_c}:w={w_c}:h={h_c}")

    if upscale in UPSCALE_MAP and mode in ['upscale_only', 'both']:
        target_w, target_h = UPSCALE_MAP[upscale]
        filters.append(
            f"scale={target_w}:{target_h}:force_original_aspect_ratio=decrease:flags=lanczos,"
            f"scale=trunc(iw/2)*2:trunc(ih/2)*2,"
            f"hqdn3d=1.5:1.5:6:6,"
            f"unsharp=5:5:0.8:5:5:0.0"
        )

    task_id = str(uuid.uuid4())
    JOBS[task_id] = {
        'status': 'starting',
        'progress': 0,
        'temp_in': temp_in,
        'temp_out': temp_out
    }

    # Start background thread
    thread = threading.Thread(target=process_video_task, args=(task_id, temp_in, temp_out, filters, upscale, mode))
    thread.daemon = True
    thread.start()

    return jsonify({"task_id": task_id})


@app.route('/progress/<task_id>', methods=['GET'])
def get_progress(task_id):
    if task_id not in JOBS:
        return jsonify({"error": "Task not found"}), 404
    
    job = JOBS[task_id]
    return jsonify({
        "status": job['status'],
        "progress": job['progress'],
        "error_msg": job.get('error_msg', '')
    })


@app.route('/download/<task_id>', methods=['GET'])
def download_result(task_id):
    if task_id not in JOBS:
        return jsonify({"error": "Task not found"}), 404
    
    job = JOBS[task_id]
    if job['status'] != 'done':
        return jsonify({"error": "Video not ready"}), 400
        
    out_file = job['temp_out']
    
    # We will serve the file, but we shouldn't immediately delete it 
    # because send_file needs it. We can let the OS temp dir clean it up 
    # eventually, or use a cleanup script. For this demo, it's fine.
    return send_file(out_file, mimetype='video/mp4', as_attachment=False)


# ─── Auth & Payment Routes ──────────────────────────────────────────────────

@app.route('/auth/login', methods=['POST'])
def login():
    data = request.json
    token = data.get('credential')
    
    if not token:
        return jsonify({"error": "No token provided"}), 400
        
    try:
        # For testing, bypass verification if Client ID isn't set
        if GOOGLE_CLIENT_ID == "YOUR_GOOGLE_CLIENT_ID":
            userid = "demo123"
            email = "demo@example.com"
            name = "Demo User"
            picture = ""
        else:
            idinfo = id_token.verify_oauth2_token(token, google_requests.Request(), GOOGLE_CLIENT_ID)
            userid = idinfo['sub']
            email = idinfo['email']
            name = idinfo.get('name')
            picture = idinfo.get('picture')
            
        user = User.query.filter_by(email=email).first()
        if not user:
            user = User(id=userid, email=email, name=name, picture=picture)
            db.session.add(user)
            db.session.commit()
            
        refresh_usage_limits(user)
            
        return jsonify({
            "message": "Login successful",
            "user": {
                "email": user.email,
                "name": user.name,
                "picture": user.picture,
                "tier": user.subscription_tier,
                "videos_processed_today": user.videos_processed_today,
                "expiry": user.subscription_expiry.isoformat() if user.subscription_expiry else None
            },
            "token": token # In a real app, generate a secure JWT here. For simplicity, we just reuse the Google token.
        })
    except ValueError as e:
        return jsonify({"error": "Invalid token", "details": str(e)}), 401

def generate_paypal_token():
    auth = (PAYPAL_CLIENT_ID, PAYPAL_SECRET)
    headers = {"Content-Type": "application/x-www-form-urlencoded"}
    data = {"grant_type": "client_credentials"}
    response = py_requests.post(f"{PAYPAL_API_BASE}/v1/oauth2/token", auth=auth, headers=headers, data=data)
    if response.status_code == 200:
        return response.json()['access_token']
    return None

@app.route('/api/orders', methods=['POST'])
@token_required
def create_order():
    user = request.user
    data = request.json
    package = data.get('package') # 'basic' or 'pro'
    
    price = '6.00' if package == 'basic' else '10.00' if package == 'pro' else None
    if not price:
        return jsonify({"error": "Invalid package"}), 400

    token = generate_paypal_token()
    if not token:
        # Mock successful order ID for sandbox testing if PayPal creds are missing
        if PAYPAL_CLIENT_ID == "YOUR_PAYPAL_CLIENT_ID":
            return jsonify({"id": "MOCK_ORDER_ID_" + package.upper()})
        return jsonify({"error": "Failed to authenticate with PayPal"}), 500
        
    headers = {
        "Content-Type": "application/json",
        "Authorization": f"Bearer {token}"
    }
    
    payload = {
        "intent": "CAPTURE",
        "purchase_units": [{
            "amount": {
                "currency_code": "USD",
                "value": price
            }
        }]
    }
    
    response = py_requests.post(f"{PAYPAL_API_BASE}/v2/checkout/orders", headers=headers, json=payload)
    return jsonify(response.json()), response.status_code

@app.route('/api/orders/<order_id>/capture', methods=['POST'])
@token_required
def capture_order(order_id):
    user = request.user
    package = request.json.get('package') # 'basic' or 'pro'
    
    if PAYPAL_CLIENT_ID == "YOUR_PAYPAL_CLIENT_ID" and order_id.startswith("MOCK_ORDER_ID"):
        # Mock success
        user.subscription_tier = package
        user.subscription_expiry = datetime.now() + timedelta(days=30)
        db.session.commit()
        return jsonify({"status": "COMPLETED"})

    token = generate_paypal_token()
    headers = {
        "Content-Type": "application/json",
        "Authorization": f"Bearer {token}"
    }
    
    response = py_requests.post(f"{PAYPAL_API_BASE}/v2/checkout/orders/{order_id}/capture", headers=headers)
    data = response.json()
    
    if data.get('status') == 'COMPLETED':
        user.subscription_tier = package
        user.subscription_expiry = datetime.now() + timedelta(days=30)
        db.session.commit()
        
    return jsonify(data), response.status_code

# ─── Serve Frontend ─────────────────────────────────────────────────────────

@app.route('/', defaults={'path': ''})
@app.route('/<path:path>')
def serve_frontend(path):
    if path and os.path.exists(os.path.join(DIST_DIR, path)):
        return send_from_directory(DIST_DIR, path)
    return send_from_directory(DIST_DIR, 'index.html')


if __name__ == '__main__':
    print("=" * 55)
    print("  WatermarkRemover AI  -  http://localhost:5000")
    print("=" * 55)
    app.run(host='0.0.0.0', port=5000, debug=False)
