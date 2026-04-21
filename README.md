# JN Garage Detail V2 Full Stack

Versión con frontend React y backend Flask.

## Estructura
- `frontend/` → React + Vite
- `backend/` → Flask + SQLAlchemy

## Login demo
- usuario: `julian`
- clave: `1234`

## Correr local

### Backend
```bash
cd backend
python -m venv venv
# Windows:
venv\Scripts\activate
# Mac/Linux:
# source venv/bin/activate
pip install -r requirements.txt
python run.py
```

### Frontend
En otra terminal:
```bash
cd frontend
npm install
npm run dev
```

## Variables frontend
Creá `frontend/.env`:
```env
VITE_API_URL=http://localhost:5000/api
```

## Base de datos
- Local: usa SQLite por defecto
- Producción: cambiá `DATABASE_URL` por tu PostgreSQL

## Deploy recomendado
- Frontend: Vercel
- Backend: Render
- DB: Render PostgreSQL o Neon

## Variables backend en producción
- `SECRET_KEY`
- `DATABASE_URL`

## Nota importante
Te lo dejé listo para arrancar, pero el login sigue usando contraseñas demo simples. Para una versión más segura habría que hashear contraseñas y agregar refresh/login mejorado.
