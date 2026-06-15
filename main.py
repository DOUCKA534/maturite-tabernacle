import webview
import json
import os
import hashlib
from threading import Thread
from http.server import HTTPServer, SimpleHTTPRequestHandler

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
SONGS_FILE = os.path.join(BASE_DIR, "songs", "chansons.json")
CONFIG_FILE = os.path.join(BASE_DIR, "config.json")

# Créer le fichier config si il n'existe pas
if not os.path.exists(CONFIG_FILE):
    with open(CONFIG_FILE, "w") as f:
        pwd_hash = hashlib.sha256("admin123".encode()).hexdigest()
        json.dump({"password": pwd_hash}, f)

# Serveur local pour servir les fichiers
class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=BASE_DIR, **kwargs)
    def log_message(self, format, *args):
        pass  # Silence les logs

def start_server():
    server = HTTPServer(('127.0.0.1', 8080), Handler)
    server.serve_forever()

Thread(target=start_server, daemon=True).start()

class API:

    def get_base_dir(self):
     return BASE_DIR

    def get_songs(self):
        with open(SONGS_FILE, "r", encoding="utf-8") as f:
            songs = json.load(f)
        return sorted(songs, key=lambda s: s["titre"].lower())

    def add_song(self, titre, couplets):
        songs = self.get_songs()
        new_id = max((s["id"] for s in songs), default=0) + 1
        songs.append({"id": new_id, "titre": titre, "couplets": couplets})
        self._save_songs(songs)
        return True

    def update_song(self, id, titre, couplets):
        songs = self.get_songs()
        for s in songs:
            if s["id"] == id:
                s["titre"] = titre
                s["couplets"] = couplets
        self._save_songs(songs)
        return True

    def delete_song(self, id):
        songs = self.get_songs()
        songs = [s for s in songs if s["id"] != id]
        self._save_songs(songs)
        return True

    def _save_songs(self, songs):
        with open(SONGS_FILE, "w", encoding="utf-8") as f:
            json.dump(songs, f, ensure_ascii=False, indent=2)

    def check_password(self, password):
        with open(CONFIG_FILE, "r") as f:
            config = json.load(f)
        pwd_hash = hashlib.sha256(password.encode()).hexdigest()
        return pwd_hash == config["password"]

    def change_password(self, old_password, new_password):
        if not self.check_password(old_password):
            return False
        with open(CONFIG_FILE, "w") as f:
            pwd_hash = hashlib.sha256(new_password.encode()).hexdigest()
            json.dump({"password": pwd_hash}, f)
        return True

api = API()
window = webview.create_window(
    "Maturité Tabernacle",
    "http://127.0.0.1:8080/ui/index.html",
    js_api=api,
    width=1280,
    height=780,
    min_size=(800, 600)
)
webview.start(debug=True)
