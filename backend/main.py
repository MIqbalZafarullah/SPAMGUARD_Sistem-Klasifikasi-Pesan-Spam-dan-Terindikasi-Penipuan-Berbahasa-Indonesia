from contextlib import asynccontextmanager
import logging

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from .inference import InferenceEngine
from .schemas import ApiError, HealthResponse, PredictionRequest, PredictionResponse

logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.engine = InferenceEngine()
    yield


app = FastAPI(title="SpamGuard API", version="1.0", lifespan=lifespan)


@app.exception_handler(RequestValidationError)
async def invalid_input_handler(_request: Request, _error: RequestValidationError) -> JSONResponse:
    error = ApiError(code="invalid_input", message="Masukkan pesan berisi 1–2.000 karakter.")
    return JSONResponse(status_code=422, content=error.model_dump())


@app.get("/api/health", response_model=HealthResponse)
def health(request: Request) -> HealthResponse:
    return HealthResponse(status="ready", model_name=request.app.state.engine.model_name)


@app.post("/api/predict", response_model=PredictionResponse,
          responses={422: {"model": ApiError}, 500: {"model": ApiError}})
def predict(payload: PredictionRequest, request: Request) -> PredictionResponse | JSONResponse:
    try:
        return request.app.state.engine.predict(payload.text)
    except Exception as error:
        logger.error("Prediksi gagal (%s)", type(error).__name__)
        response = ApiError(code="inference_error", message="Analisis gagal. Coba lagi.")
        return JSONResponse(status_code=500, content=response.model_dump())
