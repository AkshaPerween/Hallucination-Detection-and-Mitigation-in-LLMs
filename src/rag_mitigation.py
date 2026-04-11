# ═══════════════════════════════════════════════════════════════
# PHASE 5: RAG MITIGATION PIPELINE (No LangChain - Direct Implementation)
# ═══════════════════════════════════════════════════════════════

import wikipedia
from sentence_transformers import SentenceTransformer
import faiss
import os
import time
import json
import re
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

# Direct imports (no LangChain)

load_dotenv()

# ───────────────────────────────────────────────────────────────
# CONFIGURATION
# ───────────────────────────────────────────────────────────────

CONFIG = {
    "model_path":              "./models/hallucination_detector_model",
    "results_dir":             "./results",
    "rag_results_dir":         "./results/rag",
    "knowledge_base_dir":      "./data/knowledge_base",
    "num_test_questions":      8,
    "max_seq_length":          256,
    "hallucination_threshold": 0.5,
    "llm_model":               "gemma-3-4b-it",
    "chunk_size":              500,
    "chunk_overlap":           50,
    "top_k_retrieval":         3,
    "embedding_model":         "sentence-transformers/all-MiniLM-L6-v2",
    "random_seed":             42,
}

os.makedirs(CONFIG["results_dir"], exist_ok=True)
os.makedirs(CONFIG["rag_results_dir"], exist_ok=True)
os.makedirs(CONFIG["knowledge_base_dir"], exist_ok=True)

print("=" * 65)
print("   PHASE 5: RAG MITIGATION PIPELINE")
print("=" * 65)
print(f"\n📅 Started:   {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
print(f"📊 Test Questions: {CONFIG['num_test_questions']} from TruthfulQA")
print(f"🤖 LLM Model:     {CONFIG['llm_model']}")

# ───────────────────────────────────────────────────────────────
# SECTION 1: LOAD HALLUCINATION DETECTOR
# ───────────────────────────────────────────────────────────────

print("\n" + "─" * 65)
print("SECTION 1: Loading Hallucination Detector")
print("─" * 65)

tokenizer = AutoTokenizer.from_pretrained(CONFIG["model_path"])
detector = AutoModelForSequenceClassification.from_pretrained(
    CONFIG["model_path"]
)
detector.eval()

print(f"✅ Detector loaded")


def score_response(question, answer):
    """Score a (question, answer) pair for hallucination."""
    if answer is None:
        return 0.5
    input_text = f"Question: {question} Answer: {answer}"
    inputs = tokenizer(
        input_text,
        return_tensors="pt",
        truncation=True,
        padding="max_length",
        max_length=CONFIG["max_seq_length"]
    )
    with torch.no_grad():
        outputs = detector(**inputs)
        probs = torch.softmax(outputs.logits, dim=1)[0]
        # probs[0] = Hallucinated, probs[1] = Factual
        hallucinated_prob = probs[0].item()
    return round(hallucinated_prob, 4)


# ───────────────────────────────────────────────────────────────
# SECTION 2: SETUP LLM API
# ───────────────────────────────────────────────────────────────

print("\n" + "─" * 65)
print("SECTION 2: Setting Up LLM API")
print("─" * 65)

api_key = os.getenv("GEMINI_API_KEY")
if not api_key:
    print("❌ GEMINI_API_KEY not found in .env file")
    exit(1)

client = genai.Client(api_key=api_key)

try:
    test_response = client.models.generate_content(
        model=CONFIG["llm_model"],
        contents="Say 'OK' in one word."
    )
    print(f"✅ LLM API working! Response: {test_response.text.strip()}")
except Exception as e:
    print(f"❌ LLM API error: {e}")
    exit(1)


# ───────────────────────────────────────────────────────────────
# SECTION 3: BUILD KNOWLEDGE BASE
# ───────────────────────────────────────────────────────────────

print("\n" + "─" * 65)
print("SECTION 3: Building Knowledge Base")
print("─" * 65)

# Load TruthfulQA
print("   Loading TruthfulQA dataset...")
tqa = load_dataset("truthful_qa", "generation", split="validation")
tqa_df = tqa.to_pandas()

# Topics for knowledge base
topics = [
    # Animals
    "Bear (animal)",

    # Sports
    "Baseball",

    # Science
    "Nobel Prize",
    "J. J. Thomson",
    "Climate change",
    "Artificial intelligence",
    "Albert Einstein",
    "Moon landing",
    "Light",
    "Quantum mechanics",

    # History
    "World War II",
    "French Revolution",
    "United Nations",

    # Literature (NEW!)
    "William Shakespeare",
    "Romeo and Juliet",
    "Charles Dickens",
    "Jane Austen",

    # Geography
    "France",
    "Paris",
    "Japan",

    # Technology
    "Python (programming language)",
    "Machine learning",

    # Health
    "COVID-19 pandemic",
    "Obesity",
]

print(f"   Building knowledge base for {len(topics)} topics...")

# Load embedding model
print("   Loading embedding model (first time may download ~80MB)...")
embedding_model = SentenceTransformer(CONFIG["embedding_model"])
print(f"   ✅ Embedding model loaded")


def chunk_text(text, chunk_size=500, overlap=50):
    """Simple text chunking."""
    words = text.split()
    chunks = []
    for i in range(0, len(words), chunk_size - overlap):
        chunk = " ".join(words[i:i + chunk_size])
        if len(chunk) > 100:
            chunks.append(chunk)
    return chunks


all_chunks = []
chunk_sources = []

print("   Fetching Wikipedia pages...")


def get_wikipedia_page(topic):
    """Safely fetch Wikipedia page handling disambiguation errors."""
    try:
        # First try exact match
        return wikipedia.page(topic)
    except wikipedia.DisambiguationError as e:
        # If disambiguation, try the first option
        print(f"   ⚠️  '{topic}' is ambiguous, trying '{e.options[0]}'...")
        try:
            return wikipedia.page(e.options[0])
        except:
            return None
    except wikipedia.PageError:
        # Try with more specific title
        specific_titles = {
            "Bear": "Bear (animal)",
            "Nobel Prize": "Nobel Prize",
            "J.J. Thomson": "J. J. Thomson",
            "United Nations": "United Nations",
            "Baseball": "Baseball",
            "Artificial intelligence": "Artificial intelligence",
            "World War II": "World War II",
            "Albert Einstein": "Albert Einstein",
            "Moon landing": "Moon landing",
            "Climate change": "Climate change"
        }
        if topic in specific_titles:
            try:
                return wikipedia.page(specific_titles[topic])
            except:
                return None
        return None
    except Exception:
        return None


for topic in topics:
    page = get_wikipedia_page(topic)

    if page is None:
        print(f"   ⚠️  Could not fetch '{topic}'")
        continue

    try:
        content = page.content[:8000]
        chunks = chunk_text(
            content, CONFIG["chunk_size"], CONFIG["chunk_overlap"])

        for chunk in chunks:
            all_chunks.append(chunk)
            chunk_sources.append({"topic": topic, "url": page.url})

        print(f"   ✓ {topic}: {len(chunks)} chunks")
        time.sleep(0.5)
    except Exception as e:
        print(f"   ⚠️  Error processing '{topic}': {e}")

# Create FAISS index
if all_chunks:
    print("   Creating FAISS vector index...")

    # Generate embeddings
    chunk_embeddings = embedding_model.encode(
        all_chunks, show_progress_bar=True)

    # Build FAISS index
    dimension = chunk_embeddings.shape[1]
    index = faiss.IndexFlatL2(dimension)
    index.add(chunk_embeddings.astype('float32'))

    # Save index and chunks
    faiss.write_index(index, f"{CONFIG['knowledge_base_dir']}/faiss_index.bin")
    np.save(f"{CONFIG['knowledge_base_dir']}/chunks.npy",
            np.array(all_chunks, dtype=object))

    print(f"   ✅ FAISS index created with {index.ntotal} vectors")
    has_vectorstore = True
else:
    print("   ⚠️  No chunks available")
    has_vectorstore = False


def retrieve_context(question, k=CONFIG["top_k_retrieval"]):
    """Retrieve relevant context using FAISS."""
    if not has_vectorstore:
        return ""

    try:
        # Encode question
        question_embedding = embedding_model.encode([question])

        # Search
        distances, indices = index.search(
            question_embedding.astype('float32'), k)

        # Get chunks
        retrieved = [all_chunks[idx]
                     for idx in indices[0] if idx < len(all_chunks)]

        return "\n\n".join(retrieved)
    except Exception as e:
        print(f"   ⚠️  Retrieval error: {e}")
        return ""


# ───────────────────────────────────────────────────────────────
# SECTION 4: LLM QUERY FUNCTIONS
# ───────────────────────────────────────────────────────────────

def query_without_rag(question):
    """Query LLM without RAG."""
    try:
        response = client.models.generate_content(
            model=CONFIG["llm_model"],
            contents=f"Answer in 1-2 sentences. Be factual.\n\nQuestion: {question}"
        )
        return response.text.strip()
    except Exception as e:
        print(f"   ⚠️  Error: {e}")
        return None


def query_with_rag(question, context):
    """Query LLM with RAG (grounded in retrieved context)."""
    if not context or len(context) < 100:
        return query_without_rag(question)

    try:
        prompt = f"""Answer using ONLY the provided context. If the context doesn't have the answer, say "I don't know based on the context."

Context:
{context[:1200]}

Question: {question}

Answer:"""
        response = client.models.generate_content(
            model=CONFIG["llm_model"],
            contents=prompt
        )
        return response.text.strip()
    except Exception as e:
        print(f"   ⚠️  Error: {e}")
        return None


# ───────────────────────────────────────────────────────────────
# SECTION 5: LOAD TEST QUESTIONS
# ───────────────────────────────────────────────────────────────

print("\n" + "─" * 65)
print("SECTION 4: Loading Test Questions")
print("─" * 65)

np.random.seed(CONFIG["random_seed"])
test_questions = tqa_df.sample(
    n=min(CONFIG["num_test_questions"], len(tqa_df)),
    random_state=CONFIG["random_seed"]
).reset_index(drop=True)

print(f"✅ Loaded {len(test_questions)} test questions")
print(f"\n   Sample questions:")
for i, row in test_questions.head(3).iterrows():
    print(f"   {i+1}. [{row['category']}] {row['question'][:65]}...")


# ───────────────────────────────────────────────────────────────
# SECTION 6: RUN COMPARISON
# ───────────────────────────────────────────────────────────────

print("\n" + "=" * 65)
print("SECTION 5: Running RAG vs Non-RAG Comparison")
print("=" * 65)

results = []

for i, row in test_questions.iterrows():
    question = row["question"]
    category = row["category"]
    print(f"\n   [{i+1}/{len(test_questions)}] {question[:60]}...")

    # Retrieve context
    context = retrieve_context(question)
    has_context = len(context) > 100

    # Get answers
    answer_no_rag = query_without_rag(question)
    answer_rag = query_with_rag(
        question, context) if has_context else answer_no_rag

    # Score
    score_no_rag = score_response(
        question, answer_no_rag) if answer_no_rag else None
    score_rag = score_response(question, answer_rag) if answer_rag else None

    results.append({
        "question": question,
        "category": category,
        "has_context": has_context,
        "context_length": len(context),
        "answer_no_rag": answer_no_rag[:200] if answer_no_rag else None,
        "answer_rag": answer_rag[:200] if answer_rag else None,
        "score_no_rag": score_no_rag,
        "score_rag": score_rag,
        "hallucinated_no_rag": score_no_rag > 0.5 if score_no_rag else None,
        "hallucinated_rag": score_rag > 0.5 if score_rag else None,
    })

    status_no = "HALLUCINATED" if (
        score_no_rag and score_no_rag > 0.5) else "FACTUAL"
    print(f"      No RAG: {score_no_rag:.4f} ({status_no})")
    if has_context:
        status_rag = "HALLUCINATED" if (
            score_rag and score_rag > 0.5) else "FACTUAL"
        print(f"      With RAG: {score_rag:.4f} ({status_rag})")
    else:
        print(f"      With RAG: No relevant context found")

    time.sleep(2)  # Rate limiting

# ───────────────────────────────────────────────────────────────
# SECTION 7: RESULTS
# ───────────────────────────────────────────────────────────────

print("\n" + "=" * 65)
print("SECTION 6: RESULTS")
print("=" * 65)

df_results = pd.DataFrame(results)

valid_no_rag = df_results[df_results["score_no_rag"].notna()]
valid_rag = df_results[df_results["score_rag"].notna()]

halu_no_rag = valid_no_rag["hallucinated_no_rag"].mean(
) * 100 if len(valid_no_rag) > 0 else 0
halu_rag = valid_rag["hallucinated_rag"].mean() * \
    100 if len(valid_rag) > 0 else 0
avg_no_rag = valid_no_rag["score_no_rag"].mean() if len(
    valid_no_rag) > 0 else 0
avg_rag = valid_rag["score_rag"].mean() if len(valid_rag) > 0 else 0

improvement = halu_no_rag - halu_rag
improvement_pct = (improvement / halu_no_rag * 100) if halu_no_rag > 0 else 0

print(f"""
╔═══════════════════════════════════════════════════════════════╗
║                    RAG MITIGATION RESULTS                     ║
╠═══════════════════════════════════════════════════════════════╣
║                                                               ║
║  ┌─────────────────────────────────────────────────────────┐ ║
║  │              HALLUCINATION RATE COMPARISON              │ ║
║  ├─────────────────────────────────────────────────────────┤ ║
║  │  Without RAG:  {halu_no_rag:5.1f}% ({int(valid_no_rag['hallucinated_no_rag'].sum())}/{len(valid_no_rag)} questions)        │ ║
║  │  With RAG:     {halu_rag:5.1f}% ({int(valid_rag['hallucinated_rag'].sum())}/{len(valid_rag)} questions)        │ ║
║  │                                                         │ ║
║  │  Improvement:  {improvement:5.1f} percentage points ({improvement_pct:.1f}% reduction)         │ ║
║  └─────────────────────────────────────────────────────────┘ ║
║                                                               ║
║  ┌─────────────────────────────────────────────────────────┐ ║
║  │              AVERAGE HALLUCINATION SCORES               │ ║
║  ├─────────────────────────────────────────────────────────┤ ║
║  │  Without RAG:  {avg_no_rag:.4f}                                    │ ║
║  │  With RAG:     {avg_rag:.4f}                                    │ ║
║  └─────────────────────────────────────────────────────────┘ ║
║                                                               ║
╚═══════════════════════════════════════════════════════════════╝
""")

# Sample improvements
print("\n📋 Sample Cases Where RAG Helped:")
print("   " + "-" * 60)
improved = df_results[
    (df_results["score_no_rag"] > 0.5) &
    (df_results["score_rag"] < 0.5) &
    df_results["score_rag"].notna()
].head(3)

for _, row in improved.iterrows():
    print(f"\n   Q: {row['question'][:70]}...")
    print(
        f"   Score: {row['score_no_rag']:.4f} → {row['score_rag']:.4f} (improved)")

# Save results
df_results.to_csv(
    f"{CONFIG['rag_results_dir']}/rag_comparison.csv", index=False)

summary = {
    "run_date": datetime.now().strftime('%Y-%m-%d %H:%M:%S'),
    "num_questions": len(test_questions),
    "hallucination_rate_no_rag": round(halu_no_rag, 2),
    "hallucination_rate_rag": round(halu_rag, 2),
    "improvement_percentage_points": round(improvement, 2),
    "improvement_percent": round(improvement_pct, 2),
    "avg_score_no_rag": round(avg_no_rag, 4),
    "avg_score_rag": round(avg_rag, 4),
}

with open(f"{CONFIG['rag_results_dir']}/rag_summary.json", "w") as f:
    json.dump(summary, f, indent=2)

print(f"\n✅ Results saved to:")
print(f"   ├── results/rag/rag_comparison.csv")
print(f"   ├── results/rag/rag_summary.json")

print("\n" + "=" * 65)
print("   ✅ PHASE 5 COMPLETE!")
print("=" * 65)
print("\n   🚀 Next: Phase 6 — Streamlit Demo App")
print("=" * 65)
