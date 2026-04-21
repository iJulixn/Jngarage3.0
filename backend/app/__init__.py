from flask import Flask
from flask_cors import CORS
from .models import db
from .routes import register_routes
from .seed import seed_if_empty
import os

def create_app():
    app = Flask(__name__)
    app.config["SECRET_KEY"] = os.getenv("SECRET_KEY", "cambiar-esta-clave")
    app.config["SQLALCHEMY_DATABASE_URI"] = os.getenv("DATABASE_URL", "sqlite:///jngarage.db")
    app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False

    db.init_app(app)
    CORS(app)

    with app.app_context():
        db.create_all()
        seed_if_empty()

    register_routes(app)
    return app
