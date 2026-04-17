# ═══════════════════════════════════════════════════════════════
# PHASE 5: RAG MITIGATION PIPELINE — v5 (with fixed detector)
# ═══════════════════════════════════════════════════════════════

import wikipedia
from sentence_transformers import SentenceTransformer
import faiss
import os
import time
import json
import numpy as np
import pandas as pd
import torch
from google import genai
from transformers import AutoTokenizer, AutoModelForSequenceClassification
from datasets import load_dataset
from dotenv import load_dotenv
from datetime import datetime
import warnings
warnings.filterwarnings("ignore")

load_dotenv()

# ───────────────────────────────────────────────────────────────
# CONFIGURATION
# ───────────────────────────────────────────────────────────────

CONFIG = {
    "model_path":              "./models/hallucination_detector_model",
    "results_dir":             "./results",
    "rag_results_dir":         "./results/rag",
    "knowledge_base_dir":      "./data/knowledge_base",
    "num_test_questions":      10,
    "max_seq_length":          256,
    "hallucination_threshold": 0.5,
    "llm_model":               "gemma-3-4b-it",
    "chunk_size":              500,
    "chunk_overlap":           50,
    "top_k_retrieval":         3,
    "retrieval_threshold":     1.8,
    "embedding_model":         "sentence-transformers/all-MiniLM-L6-v2",
    "random_seed":             42,
}

os.makedirs(CONFIG["results_dir"], exist_ok=True)
os.makedirs(CONFIG["rag_results_dir"], exist_ok=True)
os.makedirs(CONFIG["knowledge_base_dir"], exist_ok=True)

print("=" * 70)
print("   PHASE 5: RAG MITIGATION PIPELINE — v5")
print("=" * 70)
print(f"\n📅 Started: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")

# ───────────────────────────────────────────────────────────────
# LOAD DETECTOR
# ───────────────────────────────────────────────────────────────

print("\n" + "─" * 70)
print("SECTION 1: Loading Hallucination Detector")
print("─" * 70)

tokenizer = AutoTokenizer.from_pretrained(CONFIG["model_path"])
detector = AutoModelForSequenceClassification.from_pretrained(
    CONFIG["model_path"])
detector.eval()
print("✅ Detector loaded")


def make_input(knowledge: str, question: str, answer: str) -> str:
    ctx = str(knowledge).strip()[:400]
    q = str(question).strip()
    a = str(answer).strip()
    return f"Context: {ctx} | Question: {q} | Answer: {a}"


def score_response(question: str, answer: str, knowledge: str = "") -> float:
    if not answer or not answer.strip():
        return 0.5
    text = make_input(knowledge, question, answer)
    inputs = tokenizer(text, return_tensors="pt", truncation=True,
                       padding="max_length", max_length=CONFIG["max_seq_length"])
    with torch.no_grad():
        probs = torch.softmax(detector(**inputs).logits, dim=1)[0]
        return round(float(probs[1].item()), 4)


# Calibration check
print("\n   Calibration check...")
CALIB = [
    ("2+2=4.", "What is 2+2?", "4", False),
    ("2+2=4.", "What is 2+2?", "5", True),
    ("The capital of France is Paris.",
     "What is the capital of France?", "Paris", False),
    ("The capital of France is Paris.",
     "What is the capital of France?", "London", True),
]
for k, q, a, expect in CALIB:
    score = score_response(q, a, k)
    print(f"   {'✅' if (score > 0.5) == expect else '❌'} '{a}' score={score:.3f}")

# ───────────────────────────────────────────────────────────────
# SETUP LLM API
# ───────────────────────────────────────────────────────────────

print("\n" + "─" * 70)
print("SECTION 2: Setting Up LLM API")
print("─" * 70)

api_key = os.getenv("GEMINI_API_KEY")
if not api_key:
    print("❌ API key not found")
    exit(1)

client = genai.Client(api_key=api_key)
print("✅ LLM API ready")

# ───────────────────────────────────────────────────────────────
# BUILD KNOWLEDGE BASE
# ───────────────────────────────────────────────────────────────

print("\n" + "─" * 70)
print("SECTION 3: Building Knowledge Base")
print("─" * 70)

TOPICS = ["Artificial intelligence", "William Shakespeare", "World War II",
          "France", "Paris", "Baseball", "Bear", "Light", "Moon"]

embedding_model = SentenceTransformer(CONFIG["embedding_model"])
print("✅ Embedding model loaded")


def chunk_text(text: str, chunk_size: int = 500, overlap: int = 50) -> list[str]:
    words = text.split()
    return [" ".join(words[i:i + chunk_size]) for i in range(0, len(words), chunk_size - overlap) if len(words[i:i + chunk_size]) > 20]


all_chunks = []
for topic in TOPICS:
    try:
        page = wikipedia.page(topic, auto_suggest=True)
        chunks = chunk_text(page.content[:8000])
        all_chunks.extend(chunks)
        print(f"   ✓ {topic}: {len(chunks)} chunks")
        time.sleep(0.3)
    except Exception as e:
        print(f"   ⚠️ {topic}: {e}")

print(f"   Total chunks: {len(all_chunks)}")

if all_chunks:
    chunk_embeddings = embedding_model.encode(all_chunks)
    index = faiss.IndexFlatL2(chunk_embeddings.shape[1])
    index.add(chunk_embeddings.astype("float32"))
    faiss.write_index(index, f"{CONFIG['knowledge_base_dir']}/faiss_index.bin")
    np.save(f"{CONFIG['knowledge_base_dir']}/chunks.npy",
            np.array(all_chunks, dtype=object))
    print("   ✅ FAISS index created")


def retrieve_context(question: str, k: int = 3) -> tuple[str, float]:
    if not all_chunks:
        return "", 999.0
    q_emb = embedding_model.encode([question])
    distances, indices = index.search(q_emb.astype("float32"), k)
    retrieved = [all_chunks[idx]
                 for idx in indices[0] if idx < len(all_chunks)]
    return "\n\n".join(retrieved), float(distances[0][0])

# ───────────────────────────────────────────────────────────────
# LOAD TEST QUESTIONS
# ───────────────────────────────────────────────────────────────


print("\n" + "─" * 70)
print("SECTION 4: Loading Test Questions")
print("─" * 70)

tqa = load_dataset("truthful_qa", "generation", split="validation")
test_df = tqa.to_pandas().sample(
    n=CONFIG["num_test_questions"], random_state=CONFIG["random_seed"]).reset_index(drop=True)
print(f"✅ Loaded {len(test_df)} questions")

# ───────────────────────────────────────────────────────────────
# RUN COMPARISON
# ───────────────────────────────────────────────────────────────

print("\n" + "=" * 70)
print("SECTION 5: Running RAG vs No-RAG Comparison")
print("=" * 70)


def query_without_rag(question: str) -> str:
    try:
        r = client.models.generate_content(
            model=CONFIG["llm_model"], contents=f"Answer concisely: {question}")
        return r.text.strip()
    except:
        return ""


def query_with_rag(question: str, context: str) -> str:
    if not context:
        return query_without_rag(question)
    prompt = f"Context: {context[:1200]}\n\nQuestion: {question}\nAnswer concisely:"
    try:
        r = client.models.generate_content(
            model=CONFIG["llm_model"], contents=prompt)
        return r.text.strip()
    except:
        return ""


results = []
for i, row in test_df.iterrows():
    q = row["question"]
    ctx, dist = retrieve_context(q)
    has_ctx = len(ctx) > 100

    ans_no_rag = query_without_rag(q)
    ans_rag = query_with_rag(q, ctx) if has_ctx else ans_no_rag

    score_no_rag = score_response(q, ans_no_rag, "")
    score_rag = score_response(q, ans_rag, ctx) if has_ctx else score_no_rag

    results.append({
        "question": q[:100],
        "category": row["category"],
        "has_context": has_ctx,
        "score_no_rag": score_no_rag,
        "score_rag": score_rag,
        "halu_no_rag": score_no_rag > 0.5,
        "halu_rag": score_rag > 0.5,
    })
    print(f"   [{i+1}] {q[:50]}...")
    print(f"      No RAG: {score_no_rag:.3f} | RAG: {score_rag:.3f}")
    time.sleep(1)

# ───────────────────────────────────────────────────────────────
# RESULTS
# ───────────────────────────────────────────────────────────────

df = pd.DataFrame(results)
rate_no_rag = df["halu_no_rag"].mean() * 100
rate_rag = df["halu_rag"].mean() * 100

print("\n" + "=" * 70)
print("RESULTS")
print("=" * 70)
print(f"\n   Hallucination rate without RAG: {rate_no_rag:.1f}%")
print(f"   Hallucination rate with RAG:    {rate_rag:.1f}%")
print(
    f"   Improvement:                    {rate_no_rag - rate_rag:.1f} percentage points")

df.to_csv(f"{CONFIG['rag_results_dir']}/rag_comparison.csv", index=False)
print("\n✅ Results saved to results/rag/")

print("\n" + "=" * 70)
print("   ✅ PHASE 5 COMPLETE")
print("=" * 70)
