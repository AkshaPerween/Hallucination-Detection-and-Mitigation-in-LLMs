from pydantic import BaseModel
from typing import Optional, Dict


class QueryRequest(BaseModel):
    question: str
    threshold: float = 0.5


class QueryResponse(BaseModel):
    answer: str
    score: float
    status: str
    context: str
    latency: str
    confidence: Dict[str, float]
