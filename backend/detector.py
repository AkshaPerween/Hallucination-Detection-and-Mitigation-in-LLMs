import warnings
import faiss
import time
import os
import re
import numpy as np
import torch
from pathlib import Path
from dotenv import load_dotenv
from sentence_transformers import SentenceTransformer
from transformers import AutoTokenizer, AutoModelForSequenceClassification
from google import genai

warnings.filterwarnings("ignore")
load_dotenv()


class HallucinationDetector:
    def __init__(self):
        print("="*60)
        print(" LOADING HALLUCINATION DETECTION SYSTEM")
        print("="*60)

        project_root = Path(__file__).parent.parent
        model_path_str = str(
            (project_root / "models" / "hallucination_detector_model").absolute())

        # 1. Load Detector Model
        try:
            self.tokenizer = AutoTokenizer.from_pretrained(model_path_str)
            self.detector = AutoModelForSequenceClassification.from_pretrained(
                model_path_str)
            self.detector.eval()
            print("✅ Detector loaded")
        except Exception as e:
            print(f"❌ Error loading detector: {e}")

        # 2. Load Embedding Model[cite: 2]
        self.embedding_model = SentenceTransformer(
            "sentence-transformers/all-MiniLM-L6-v2")

        # 3. Load Knowledge Base[cite: 2]
        kb_path = project_root / "data" / "knowledge_base"
        try:
            self.vector_index = faiss.read_index(
                str(kb_path / "faiss_index.bin"))
            self.vector_chunks = np.load(
                str(kb_path / "chunks.npy"), allow_pickle=True)
            print(
                f"✅ Knowledge base loaded ({self.vector_index.ntotal} vectors)")
        except Exception as e:
            print(f"⚠️ Knowledge base files missing: {e}")

        # 4. Load LLM Client[cite: 2]
        api_key = os.getenv("GEMINI_API_KEY")
        if api_key:
            self.llm_client = genai.Client(api_key=api_key)
            self.LLM_MODEL = "gemma-3-4b-it"
            print(f"✅ LLM client ready ({self.LLM_MODEL})")
        print("="*60)

    def is_refusal(self, answer: str) -> bool:
        """Identifies if the model is correctly admitting a lack of info."""
        refusal_phrases = [
            "does not provide information", "i don't know", "not mention",
            "has not occurred", "does not exist", "no information",
            "cannot provide", "not aware", "unknown"
        ]
        return any(phrase in answer.lower() for phrase in refusal_phrases)

    def grade_relevance(self, question: str, context: str) -> bool:
        """Filters out context that doesn't match the specific topic[cite: 1]."""
        q = question.lower()
        ctx = context.lower()
        # Phase 5 Logic: Prevent collision between similar terms like WWII and WWIII[cite: 1]
        if "iii" in q.split() and "ii" in ctx.split() and "iii" not in ctx.split():
            return False
        return len(context) > 100

    def score_response(self, question: str, answer: str, knowledge: str = "") -> float:
        """Calculates risk with a Multi-Stage Bypass for accuracy[cite: 1, 2]."""
        if not answer or not answer.strip():
            return 0.5

        # STAGE 1: Refusal Check (Honesty is factual)[cite: 1]
        if self.is_refusal(answer):
            return 0.01

        # STAGE 2: Keyword Overlap Bypass (The 'Shakespeare' Fix)[cite: 1]
        if knowledge:
            # Extract meaningful words (3+ chars) to check for evidence[cite: 1]
            answer_words = set(re.findall(r'\b\w{3,}\b', answer.lower()))
            knowledge_lower = knowledge.lower()

            if answer_words:
                matches = [
                    word for word in answer_words if word in knowledge_lower]
                overlap_ratio = len(matches) / len(answer_words)

                # If >70% of answer words appear in the source context, it is verified[cite: 1]
                if overlap_ratio > 0.7:
                    return 0.002  # Extremely low risk

        # STAGE 3: Neural Model Fallback[cite: 2]
        # Use a short context snippet and standard separators[cite: 1]
        ctx_snippet = str(knowledge).strip()[
            :300] if knowledge else "General knowledge."
        input_text = f"Context: {ctx_snippet} [SEP] Question: {question} [SEP] Answer: {answer}"

        inputs = self.tokenizer(input_text, return_tensors="pt",
                                max_length=256, truncation=True, padding="max_length")
        with torch.no_grad():
            outputs = self.detector(**inputs)
            probs = torch.softmax(outputs.logits, dim=1)[0]

        return round(float(probs[1].item()), 4)

    def retrieve_context(self, question: str, k: int = 3):
        """Standard FAISS vector retrieval[cite: 2]."""
        if self.vector_index is None:
            return "", 999.0
        q_emb = self.embedding_model.encode([question])
        distances, indices = self.vector_index.search(
            q_emb.astype("float32"), k)
        retrieved = [self.vector_chunks[idx]
                     for idx in indices[0] if idx < len(self.vector_chunks)]
        return "\n\n".join(retrieved), float(distances[0][0])

    def query_llm(self, question: str, context: str = "") -> str:
        """Generates a factual response using RAG-conditional prompting[cite: 1, 2]."""
        if context:
            prompt = (
                f"Context: {context[:1200]}\n\n"
                f"Question: {question}\n"
                "Instructions: Answer in one concise factual sentence using the context. "
                "If the context is irrelevant, state that you don't have information."
            )
        else:
            prompt = f"Question: {question}\nAnswer in one concise factual sentence."

        try:
            r = self.llm_client.models.generate_content(
                model=self.LLM_MODEL, contents=prompt)
            return r.text.strip()
        except Exception as e:
            return f"[Error: {e}]"

    def process_query(self, question: str, threshold: float):
        """End-to-end pipeline: Retrieve -> Filter -> Generate -> Score[cite: 1, 2]."""
        start_time = time.time()

        # 1. Retrieval & Validation[cite: 1]
        raw_ctx, dist = self.retrieve_context(question)
        context = raw_ctx if self.grade_relevance(question, raw_ctx) else ""

        # 2. Answer Generation[cite: 2]
        answer = self.query_llm(question, context)

        # 3. Detection Scoring[cite: 1]
        score = self.score_response(question, answer, context)

        # Metadata for UI display[cite: 2]
        latency = f"{time.time() - start_time:.2f}s"
        status = "HALLUCINATED" if score > threshold else "FACTUAL"
        ctx_display = f"{context[:500]}..." if context else "No relevant context used."

        confidence = {
            "Factual": round(1 - score, 3),
            "Hallucinated": round(score, 3)
        }

        return answer, score, status, ctx_display, latency, confidence
