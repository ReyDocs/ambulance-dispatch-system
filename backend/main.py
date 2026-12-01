"""FastAPI app: routes only."""

from fastapi import FastAPI

app = FastAPI(title="Ambulance Dispatch")


@app.get("/api/health")
def health():
    return {"status": "ok"}
