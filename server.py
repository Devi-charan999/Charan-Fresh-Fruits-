"""Small Python backend for the Fresh Fruits website (standard library only)."""

from __future__ import annotations

import json
import os
import secrets
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlparse

ROOT = Path(__file__).resolve().parent
DATA_FILE = ROOT / "data.json"
ADMIN_USER = os.environ.get("FRESH_FRUITS_ADMIN_USER", "admin")
ADMIN_PASSWORD = os.environ.get("FRESH_FRUITS_ADMIN_PASSWORD", "fresh123")
SESSIONS: set[str] = set()

DEFAULT_PRODUCTS = [
    {"id": 1, "name": "Fresh Apples", "price": "₹120 / kg", "image": "https://images.unsplash.com/photo-1568702846914-96b305d2aaeb?w=600"},
    {"id": 2, "name": "Fresh Oranges", "price": "₹80 / kg", "image": "https://images.unsplash.com/photo-1547514701-42782101795e?w=600"},
    {"id": 3, "name": "Fresh Mangoes", "price": "₹100 / kg", "image": "https://images.unsplash.com/photo-1553279768-865429fa0078?w=600"},
    {"id": 4, "name": "Fresh Grapes", "price": "₹90 / kg", "image": "https://images.unsplash.com/photo-1537640538966-79f369143f8f?w=600"},
    {"id": 5, "name": "Fresh Strawberries", "price": "₹180 / box", "image": "https://images.unsplash.com/photo-1464965911861-746a04b4bca6?w=600"},
    {"id": 6, "name": "Fresh Bananas", "price": "₹50 / dozen", "image": "https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?w=600"},
    {"id": 7, "name": "Fresh Pineapples", "price": "₹25 / each", "image": "https://images.unsplash.com/photo-1550258987-190a2d41a8ba?w=600"},
    {"id": 8, "name": "Fresh Avocados", "price": "₹150 / kg", "image": "https://images.unsplash.com/photo-1523049673857-eb18f1d7b578?w=600"},
]


def load_data():
    if DATA_FILE.exists():
        try:
            data = json.loads(DATA_FILE.read_text(encoding="utf-8"))
            data.setdefault("products", DEFAULT_PRODUCTS.copy())
            data.setdefault("enquiries", [])
            for wanted in DEFAULT_PRODUCTS[-2:]:
                current = next((p for p in data["products"] if p.get("name", "").casefold() == wanted["name"].casefold()), None)
                if current:
                    current["price"] = wanted["price"]
                else:
                    data["products"].append(wanted.copy())
            save_data(data)
            return data
        except (json.JSONDecodeError, OSError):
            pass
    data = {"products": DEFAULT_PRODUCTS, "enquiries": []}
    save_data(data)
    return data


def save_data(data):
    DATA_FILE.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def send_json(self, status, value):
        body = json.dumps(value, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def read_json(self):
        length = int(self.headers.get("Content-Length", "0"))
        if length > 100_000:
            raise ValueError("Request body is too large")
        return json.loads(self.rfile.read(length) or b"{}")

    def authorized(self):
        token = self.headers.get("Authorization", "").removeprefix("Bearer ")
        return token in SESSIONS

    def do_GET(self):
        path = urlparse(self.path).path
        if path == "/api/products":
            return self.send_json(200, load_data()["products"])
        if path == "/api/enquiries":
            if not self.authorized():
                return self.send_json(401, {"error": "Admin login required"})
            return self.send_json(200, load_data()["enquiries"])
        return super().do_GET()

    def do_POST(self):
        path = urlparse(self.path).path
        try:
            payload = self.read_json()
        except (ValueError, json.JSONDecodeError):
            return self.send_json(400, {"error": "Invalid request data"})

        if path == "/api/login":
            if payload.get("username") == ADMIN_USER and payload.get("password") == ADMIN_PASSWORD:
                token = secrets.token_urlsafe(32)
                SESSIONS.add(token)
                return self.send_json(200, {"token": token})
            return self.send_json(401, {"error": "Invalid username or password"})

        data = load_data()
        if path == "/api/enquiries":
            required = ("name", "email", "subject", "message")
            if any(not isinstance(payload.get(k), str) or not payload[k].strip() for k in required):
                return self.send_json(400, {"error": "Complete all enquiry fields"})
            enquiry = {"id": secrets.randbelow(2**31), **{k: payload[k].strip() for k in required}, "date": payload.get("date", "")}
            data["enquiries"].append(enquiry)
            save_data(data)
            return self.send_json(201, enquiry)

        if path == "/api/products":
            if not self.authorized():
                return self.send_json(401, {"error": "Admin login required"})
            name, price = payload.get("name"), payload.get("price")
            if not isinstance(name, str) or not name.strip() or not isinstance(price, str) or not price.strip():
                return self.send_json(400, {"error": "Product name and price are required"})
            product = {"id": secrets.randbelow(2**31), "name": name.strip()[:80], "price": price.strip()[:50], "image": payload.get("image", "")}
            data["products"].append(product)
            save_data(data)
            return self.send_json(201, product)
        return self.send_json(404, {"error": "Not found"})

    def do_DELETE(self):
        path = urlparse(self.path).path
        if not path.startswith("/api/products/"):
            return self.send_json(404, {"error": "Not found"})
        if not self.authorized():
            return self.send_json(401, {"error": "Admin login required"})
        product_id = unquote(path.rsplit("/", 1)[-1])
        data = load_data()
        data["products"] = [p for p in data["products"] if str(p.get("id")) != product_id]
        save_data(data)
        return self.send_json(200, {"ok": True})


if __name__ == "__main__":
    load_data()
    host, port = "127.0.0.1", int(os.environ.get("PORT", "8000"))
    print(f"Fresh Fruits site running at http://{host}:{port}")
    print("Admin login: admin / fresh123 (set FRESH_FRUITS_ADMIN_USER and FRESH_FRUITS_ADMIN_PASSWORD to change)")
    ThreadingHTTPServer((host, port), Handler).serve_forever()
