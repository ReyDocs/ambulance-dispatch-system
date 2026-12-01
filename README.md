# Ambulance Dispatch

## Members

- _Add member names here_

## How to run

Run the backend and frontend in two separate terminals.

### Backend (FastAPI, port 8000)

```bash
cd backend
python3 -m venv .venv                      # first time only
.venv/bin/pip install -r requirements.txt  # first time only
.venv/bin/uvicorn main:app --reload
```

On Windows, use `.venv\Scripts\` in place of `.venv/bin/`.

### Frontend (React + Vite, port 5173)

```bash
cd frontend
npm install   # first time only
npm run dev
```

Open http://localhost:5173. Requests to `/api` are proxied to the backend.
