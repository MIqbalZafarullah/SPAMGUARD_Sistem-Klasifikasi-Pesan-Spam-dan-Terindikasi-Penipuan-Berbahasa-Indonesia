from __future__ import annotations

import logging
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from .inference import InferenceEngine
from .schemas import ApiError, HealthResponse, PredictionRequest, PredictionResponse

logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    app.state.engine = InferenceEngine()
    yield


def _get_engine(request: Request) -> InferenceEngine:
    return request.app.state.engine


app = FastAPI(title="SpamGuard API", version="1.0", lifespan=lifespan)


@app.exception_handler(RequestValidationError)
async def invalid_input_handler(_request: Request, _error: RequestValidationError) -> JSONResponse:
    error = ApiError(code="invalid_input", message="Masukkan pesan berisi 1–2.000 karakter.")
    return JSONResponse(status_code=422, content=error.model_dump())


@app.exception_handler(Exception)
async def unexpected_error_handler(_request: Request, error: Exception) -> JSONResponse:
    logger.error("Prediksi gagal (%s)", type(error).__name__)
    response = ApiError(code="inference_error", message="Analisis gagal. Coba lagi.")
    return JSONResponse(status_code=500, content=response.model_dump())


@app.get("/api/health", response_model=HealthResponse)
def health(request: Request) -> HealthResponse:
    return HealthResponse(status="ready", model_name=_get_engine(request).model_name)


@app.post(
    "/api/predict",
    response_model=PredictionResponse,
    responses={422: {"model": ApiError}, 500: {"model": ApiError}},
)
def predict(payload: PredictionRequest, request: Request) -> PredictionResponse:
    return _get_engine(request).predict(payload.text)
