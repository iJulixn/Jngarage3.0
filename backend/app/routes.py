from flask import request, jsonify
from .models import db, User, Client, Service, Turn, user_to_dict, client_to_dict, service_to_dict, turn_to_dict
import jwt
from functools import wraps
from datetime import datetime, timedelta
from flask import current_app

def token_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        auth = request.headers.get("Authorization", "")
        token = auth.replace("Bearer ", "")
        if not token:
            return jsonify({"error": "Falta token"}), 401
        try:
            jwt.decode(token, current_app.config["SECRET_KEY"], algorithms=["HS256"])
        except Exception:
            return jsonify({"error": "Token inválido"}), 401
        return fn(*args, **kwargs)
    return wrapper

def register_routes(app):
    @app.get("/api/health")
    def health():
        return {"ok": True}

    @app.post("/api/login")
    def login():
        data = request.get_json() or {}
        user = User.query.filter_by(username=data.get("username"), password=data.get("password")).first()
        if not user:
            return jsonify({"error": "Usuario o contraseña incorrectos"}), 401
        token = jwt.encode(
            {"user_id": user.id, "exp": datetime.utcnow() + timedelta(days=7)},
            current_app.config["SECRET_KEY"],
            algorithm="HS256",
        )
        return {"token": token, "user": user_to_dict(user)}

    @app.get("/api/clients")
    @token_required
    def get_clients():
        return jsonify([client_to_dict(c) for c in Client.query.order_by(Client.id.desc()).all()])

    @app.post("/api/clients")
    @token_required
    def create_client():
        data = request.get_json() or {}
        c = Client(
            nombre=data.get("nombre", ""),
            telefono=data.get("telefono", ""),
            patente=data.get("patente", ""),
            vehiculo=data.get("vehiculo", ""),
            notas=data.get("notas", ""),
        )
        db.session.add(c)
        db.session.commit()
        return client_to_dict(c), 201

    @app.put("/api/clients/<int:client_id>")
    @token_required
    def update_client(client_id):
        c = Client.query.get_or_404(client_id)
        data = request.get_json() or {}
        c.nombre = data.get("nombre", c.nombre)
        c.telefono = data.get("telefono", c.telefono)
        c.patente = data.get("patente", c.patente)
        c.vehiculo = data.get("vehiculo", c.vehiculo)
        c.notas = data.get("notas", c.notas)
        db.session.commit()
        return client_to_dict(c)

    @app.get("/api/services")
    @token_required
    def get_services():
        return jsonify([service_to_dict(s) for s in Service.query.order_by(Service.id.desc()).all()])

    @app.post("/api/services")
    @token_required
    def create_service():
        data = request.get_json() or {}
        s = Service(
            nombre=data.get("nombre", ""),
            precio=int(data.get("precio", 0)),
            duracion=int(data.get("duracion", 0)),
            activo=bool(data.get("activo", True)),
            publico=bool(data.get("publico", True)),
        )
        db.session.add(s)
        db.session.commit()
        return service_to_dict(s), 201

    @app.get("/api/turns")
    @token_required
    def get_turns():
        return jsonify([turn_to_dict(t) for t in Turn.query.order_by(Turn.fecha.desc(), Turn.hora.desc()).all()])

    @app.post("/api/turns")
    @token_required
    def create_turn():
        data = request.get_json() or {}
        t = Turn(
            cliente_id=int(data.get("cliente_id")),
            servicio_id=int(data.get("servicio_id")),
            fecha=data.get("fecha", ""),
            hora=data.get("hora", ""),
            estado=data.get("estado", "pendiente"),
            cobrado=bool(data.get("cobrado", False)),
            medio_pago=data.get("medio_pago", ""),
            canal=data.get("canal", "manual"),
            notas=data.get("notas", ""),
        )
        db.session.add(t)
        db.session.commit()
        return turn_to_dict(t), 201

    @app.put("/api/turns/<int:turn_id>")
    @token_required
    def update_turn(turn_id):
        t = Turn.query.get_or_404(turn_id)
        data = request.get_json() or {}
        t.cliente_id = int(data.get("cliente_id", t.cliente_id))
        t.servicio_id = int(data.get("servicio_id", t.servicio_id))
        t.fecha = data.get("fecha", t.fecha)
        t.hora = data.get("hora", t.hora)
        t.estado = data.get("estado", t.estado)
        t.cobrado = bool(data.get("cobrado", t.cobrado))
        t.medio_pago = data.get("medio_pago", data.get("medioPago", t.medio_pago))
        t.canal = data.get("canal", t.canal)
        t.notas = data.get("notas", t.notas)
        db.session.commit()
        return turn_to_dict(t)

    @app.delete("/api/turns/<int:turn_id>")
    @token_required
    def delete_turn(turn_id):
        t = Turn.query.get_or_404(turn_id)
        db.session.delete(t)
        db.session.commit()
        return {"ok": True}
