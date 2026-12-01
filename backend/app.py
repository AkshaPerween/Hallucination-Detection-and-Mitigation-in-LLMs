from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import os
import logging
from models import QueryRequest, QueryResponse
from detector import HallucinationDetector

# 1. Configure Logging
# This allows you to see the real-time scores for queries like Shakespeare in your terminal
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# 2. Initialize FastAPI app
app = FastAPI(title="Hallucination Detection API", version="1.0.0")

# 3. Configure CORS for React
# Added common local host variations to prevent "CORS Error" in the browser
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:5173"  # Standard for newer React/Vite setups
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 4. Initialize detector
# This loads the DistilBERT model and the FAISS index
detector = HallucinationDetector()


@app.get("/")
async def root():
    """Root endpoint for API status discovery"""
    return JSONResponse({
        "message": "Hallucination Detection API",
        "version": "1.0.0",
        "status": "running",
        "knowledge_base": "Active" if detector.vector_index else "Missing"
    })


@app.get("/health")
async def health_check():
    """Health check endpoint to verify system readiness"""
    return {
        "status": "healthy",
        "model_loaded": detector.detector is not None,
        "knowledge_base_loaded": detector.vector_index is not None,
        "vector_count": int(detector.vector_index.ntotal) if detector.vector_index else 0
    }


@app.post("/api/analyze")
async def analyze_query(request: QueryRequest):
    """
    Main endpoint that processes the query through the RAG pipeline.
    """
    try:
        logger.info(
            f"Incoming Request - Question: {request.question} | Threshold: {request.threshold}")

        # Execute the full pipeline: Retrieve -> Grade -> Query -> Score[cite: 1]
        # This will now use the 'Keyword Overlap Bypass' in detector.py to fix the Shakespeare issue
        answer, score, status, context, latency, confidence = detector.process_query(
            request.question, request.threshold
        )

        # Log the internal scoring for debugging
        logger.info(
            f"Pipeline Result - Status: {status} | Score: {score} | Latency: {latency}")

        return QueryResponse(
            answer=answer,
            score=score,
            status=status,
            context=context,
            latency=latency,
            confidence=confidence
        )
    except Exception as e:
        logger.error(f"Execution Error: {str(e)}")
        # Provide a descriptive error message to the React frontend
        raise HTTPException(
            status_code=500, detail=f"Detector Error: {str(e)}")

if __name__ == "__main__":
    import uvicorn
    # 'reload=True' ensures that if you edit detector.py, the server restarts automatically
    uvicorn.run("app:app", host="127.0.0.1", port=8000, reload=True)
