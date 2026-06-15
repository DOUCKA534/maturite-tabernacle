from flask import Flask, jsonify, request, render_template, send_from_directory
import json
import os
import hashlib

app = Flask(__name__, template_folder='templates', static_folder='static')

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
SONGS_FILE = os.path.join(BASE_DIR, "songs", "chansons.json")
CONFIG_FILE = os.path.join(BASE_DIR, "config.json")

# Créer config.json si inexistant
if not os.path.exists(CONFIG_FILE):
    with open(CONFIG_FILE, "w") as f:
        pwd_hash = hashlib.sha256("admin123".encode()).hexdigest()
        json.dump({"password": pwd_hash}, f)

# ── Routes fichiers ──────────────────────────
@app.route('/')
def index():
    return render_template('index.html')

@app.route('/assets/<path:filename>')
def assets(filename):
    return send_from_directory(os.path.join(BASE_DIR, 'assets'), filename)

# ── API Chansons ─────────────────────────────
@app.route('/api/songs', methods=['GET'])
def get_songs():
    with open(SONGS_FILE, "r", encoding="utf-8") as f:
        songs = json.load(f)
    return jsonify(sorted(songs, key=lambda s: s["titre"].lower()))

@app.route('/api/songs', methods=['POST'])
def add_song():
    data = request.json
    with open(SONGS_FILE, "r", encoding="utf-8") as f:
        songs = json.load(f)
    new_id = max((s["id"] for s in songs), default=0) + 1
    songs.append({"id": new_id, "titre": data["titre"], "couplets": data["couplets"]})
    with open(SONGS_FILE, "w", encoding="utf-8") as f:
        json.dump(songs, f, ensure_ascii=False, indent=2)
    return jsonify({"success": True})

@app.route('/api/songs/<int:id>', methods=['PUT'])
def update_song(id):
    data = request.json
    with open(SONGS_FILE, "r", encoding="utf-8") as f:
        songs = json.load(f)
    for s in songs:
        if s["id"] == id:
            s["titre"] = data["titre"]
            s["couplets"] = data["couplets"]
    with open(SONGS_FILE, "w", encoding="utf-8") as f:
        json.dump(songs, f, ensure_ascii=False, indent=2)
    return jsonify({"success": True})

@app.route('/api/songs/<int:id>', methods=['DELETE'])
def delete_song(id):
    with open(SONGS_FILE, "r", encoding="utf-8") as f:
        songs = json.load(f)
    songs = [s for s in songs if s["id"] != id]
    with open(SONGS_FILE, "w", encoding="utf-8") as f:
        json.dump(songs, f, ensure_ascii=False, indent=2)
    return jsonify({"success": True})

# ── API Admin ────────────────────────────────
@app.route('/api/check-password', methods=['POST'])
def check_password():
    data = request.json
    with open(CONFIG_FILE, "r") as f:
        config = json.load(f)
    pwd_hash = hashlib.sha256(data["password"].encode()).hexdigest()
    return jsonify({"success": pwd_hash == config["password"]})

@app.route('/api/change-password', methods=['POST'])
def change_password():
    data = request.json
    with open(CONFIG_FILE, "r") as f:
        config = json.load(f)
    old_hash = hashlib.sha256(data["old_password"].encode()).hexdigest()
    if old_hash != config["password"]:
        return jsonify({"success": False})
    with open(CONFIG_FILE, "w") as f:
        pwd_hash = hashlib.sha256(data["new_password"].encode()).hexdigest()
        json.dump({"password": pwd_hash}, f)
    return jsonify({"success": True})

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 5000))
    app.run(host='0.0.0.0', port=port)