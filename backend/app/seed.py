from .models import db, User, Client, Service, Turn
from datetime import datetime

def seed_if_empty():
    if User.query.first():
        return

    users = [
        User(username="julian", password="1234", nombre="Julian", rol="admin"),
        User(username="novia", password="1234", nombre="Novia", rol="staff"),
    ]
    clients = [
        Client(nombre="Lucas Fernández", telefono="11 4587-2211", patente="AB123CD", vehiculo="Toyota Corolla 2010", notas="Cliente habitual"),
        Client(nombre="Mariano López", telefono="11 5974-8811", patente="AE456FG", vehiculo="Volkswagen Gol", notas="Le gusta turno temprano"),
    ]
    services = [
        Service(nombre="Lavado básico", precio=12000, duracion=45, activo=True, publico=True),
        Service(nombre="Lavado premium", precio=18000, duracion=75, activo=True, publico=True),
        Service(nombre="Pulido de ópticas", precio=25000, duracion=90, activo=True, publico=True),
        Service(nombre="Pulido de pintura", precio=55000, duracion=240, activo=True, publico=False),
    ]

    db.session.add_all(users + clients + services)
    db.session.commit()

    today = datetime.now().strftime("%Y-%m-%d")
    turns = [
        Turn(cliente_id=clients[0].id, servicio_id=services[0].id, fecha=today, hora="09:00", estado="pendiente", cobrado=False, medio_pago="", canal="manual", notas=""),
        Turn(cliente_id=clients[1].id, servicio_id=services[2].id, fecha=today, hora="11:00", estado="en_proceso", cobrado=True, medio_pago="transferencia", canal="manual", notas="Trajo ópticas muy opacas"),
    ]
    db.session.add_all(turns)
    db.session.commit()
