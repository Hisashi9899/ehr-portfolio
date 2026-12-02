from fastapi import APIRouter, HTTPException

from ..application import services

router = APIRouter(prefix="/v1")


@router.get("/health")
def health() -> dict:
    return {"ok": True}


@router.post("/briefing")
def briefing(ctx: dict) -> dict:
    if "patient" not in ctx:
        raise HTTPException(status_code=422, detail="patient context is required")
    return services.build_briefing(ctx)


@router.post("/schedule")
def schedule(ctx: dict) -> dict:
    return services.build_schedule(ctx)


@router.post("/record-draft")
def record_draft(ctx: dict) -> dict:
    return services.build_record_draft(ctx)
