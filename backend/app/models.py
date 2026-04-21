from flask_sqlalchemy import SQLAlchemy
from datetime import datetime

db = SQLAlchemy()

class User(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    password = db.Column(db.String(120), nullable=False)
    nombre = db.Column(db.String(120), nullable=False)
    rol = db.Column(db.String(50), nullable=False, default="staff")

class Client(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    nombre = db.Column(db.String(120), nullable=False)
    telefono = db.Column(db.String(50), nullable=False)
    patente = db.Column(db.String(20))
    vehiculo = db.Column(db.String(120))
    notas = db.Column(db.Text)

class Service(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    nombre = db.Column(db.String(120), nullable=False)
    precio = db.Column(db.Integer, nullable=False, default=0)
    duracion = db.Column(db.Integer, nullable=False, default=0)
    activo = db.Column(db.Boolean, default=True)
    publico = db.Column(db.Boolean, default=True)

class Turn(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    cliente_id = db.Column(db.Integer, db.ForeignKey("client.id"), nullable=False)
    servicio_id = db.Column(db.Integer, db.ForeignKey("service.id"), nullable=False)
    fecha = db.Column(db.String(10), nullable=False)
    hora = db.Column(db.String(5), nullable=False)
    estado = db.Column(db.String(30), nullable=False, default="pendiente")
    cobrado = db.Column(db.Boolean, default=False)
    medio_pago = db.Column(db.String(50), default="")
    canal = db.Column(db.String(30), default="manual")
    notas = db.Column(db.Text, default="")

def user_to_dict(u):
    return {"id": u.id, "username": u.username, "nombre": u.nombre, "rol": u.rol}

def client_to_dict(c):
    return {"id": c.id, "nombre": c.nombre, "telefono": c.telefono, "patente": c.patente or "", "vehiculo": c.vehiculo or "", "notas": c.notas or ""}

def service_to_dict(s):
    return {"id": s.id, "nombre": s.nombre, "precio": s.precio, "duracion": s.duracion, "activo": s.activo, "publico": s.publico}

def turn_to_dict(t):
    return {
        "id": t.id,
        "cliente_id": t.cliente_id,
        "servicio_id": t.servicio_id,
        "fecha": t.fecha,
        "hora": t.hora,
        "estado": t.estado,
        "cobrado": t.cobrado,
        "medio_pago": t.medio_pago or "",
        "canal": t.canal or "manual",
        "notas": t.notas or "",
    }
