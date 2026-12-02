from fastapi import FastAPI

from .api.routes import router

app = FastAPI(title="Rehab EHR — Morning Brief & Record Engine", version="0.1.0")
app.include_router(router)
