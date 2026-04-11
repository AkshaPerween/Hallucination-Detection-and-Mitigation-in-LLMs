# ═══════════════════════════════════════════════════════════════
# PHASE 6: HALLUCINATION DETECTION & RAG DEMO (FIXED LABELS)
# ═══════════════════════════════════════════════════════════════

import warnings
import faiss
from dotenv import load_dotenv
from sentence_transformers import SentenceTransformer
from transformers import AutoTokenizer, AutoModelForSequenceClassification
from google import genai
import gradio as gr
import torch
import numpy as np
import os
import sys

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

warnings.filterwarnings("ignore")

load_dotenv()

# ───────────────────────────────────────────────────────────────
# LOAD MODELS
# ───────────────────────────────────────────────────────────────

print("=" * 50)
print("Loading models...")
print("=" * 50)

# Load detector
model_path = "./models/hallucination_detector_model"
tokenizer = AutoTokenizer.from_pretrained(model_path)
detector = AutoModelForSequenceClassification.from_pretrained(model_path)
detector.eval()
print("✅ Detector loaded")

# Load embeddings
embedding_model = SentenceTransformer("sentence-transformers/all-MiniLM-L6-v2")
print("✅ Embeddings loaded")

# Load vector store
kb_path = "./data/knowledge_base"
index_path = f"{kb_path}/faiss_index.bin"
chunks_path = f"{kb_path}/chunks.npy"

vector_index = None
vector_chunks = None

if os.path.exists(index_path) and os.path.exists(chunks_path):
    vector_index = faiss.read_index(index_path)
    vector_chunks = np.load(chunks_path, allow_pickle=True)
    print(f"✅ Vector store loaded: {len(vector_chunks)} chunks")
else:
    print("⚠️ Vector store not found")

# Load LLM client
api_key = os.getenv("GEMINI_API_KEY")
if api_key:
    llm_client = genai.Client(api_key=api_key)
    print("✅ LLM client ready")
else:
    llm_client = None
    print("❌ API key not found")

print("=" * 50)
print("Ready! Starting Gradio app...")
print("=" * 50)

# ───────────────────────────────────────────────────────────────
# FUNCTIONS
# ───────────────────────────────────────────────────────────────


def score_response(question, answer):
    """Score a response for hallucination - FIXED LABEL MAPPING."""
    if answer is None:
        return 0.5
    input_text = f"Question: {question} Answer: {answer}"
    inputs = tokenizer(input_text, return_tensors="pt",
                       truncation=True, max_length=256)
    with torch.no_grad():
        outputs = detector(**inputs)
        probs = torch.softmax(outputs.logits, dim=1)[0]
        # Based on testing: probs[0] = Factual, probs[1] = Hallucinated
        # So return probs[1] for hallucination probability
        return probs[1].item()


def retrieve_context(question, k=3):
    if vector_index is None or vector_chunks is None:
        return ""
    q_emb = embedding_model.encode([question])
    distances, indices = vector_index.search(q_emb.astype('float32'), k)
    retrieved = []
    for idx in indices[0]:
        if idx < len(vector_chunks):
            retrieved.append(vector_chunks[idx])
    return "\n\n".join(retrieved)


def query_llm(question, context=None):
    if llm_client is None:
        return "API key not configured. Please check .env file."
    try:
        if context and len(context) > 100:
            prompt = f"""Answer this question accurately.

Context (for reference): {context[:800]}

Question: {question}

Answer concisely:"""
        else:
            prompt = f"Answer this question concisely in 1-2 sentences.\n\nQuestion: {question}"

        response = llm_client.models.generate_content(
            model="gemma-3-4b-it", contents=prompt)
        return response.text.strip()
    except Exception as e:
        return f"Error: {e}"


def process(question, use_rag, threshold):
    """Process the question and return response."""
    if not question or question.strip() == "":
        return "Please enter a question.", 0.5

    # Get context
    context = retrieve_context(question) if use_rag else ""

    # Get response
    response = query_llm(question, context if use_rag else "")

    # Score (now correctly returns hallucination probability)
    score = score_response(question, response)
    is_hallucination = score > threshold

    # Format output
    if is_hallucination:
        verdict = "⚠️ HALLUCINATED"
        emoji = "🔴"
    else:
        verdict = "✅ FACTUAL"
        emoji = "🟢"

    output = f"""{emoji} **{response}**

---
**Verdict:** {verdict}
**Hallucination Score:** {score:.3f}
**Threshold:** {threshold}
**RAG Used:** {use_rag}
"""

    if use_rag and len(context) > 100:
        output += f"\n**Context retrieved:** {context[:200]}..."

    return output, score

# ───────────────────────────────────────────────────────────────
# CREATE INTERFACE
# ───────────────────────────────────────────────────────────────


with gr.Blocks(title="Hallucination Detector", theme=gr.themes.Soft()) as demo:
    gr.Markdown("# 🔍 LLM Hallucination Detection System")
    gr.Markdown(
        "Detects hallucinations in LLM responses using DistilBERT (96.7% accuracy)")

    with gr.Row():
        with gr.Column():
            question = gr.Textbox(
                label="Your Question",
                placeholder="Type your question here...",
                lines=3
            )

            with gr.Row():
                use_rag = gr.Checkbox(label="Enable RAG", value=True)
                threshold = gr.Slider(
                    label="Hallucination Threshold", minimum=0, maximum=1, value=0.5, step=0.05)

            submit = gr.Button("Analyze", variant="primary", size="lg")

        with gr.Column():
            output = gr.Markdown(label="Response")
            score_display = gr.Number(
                label="Hallucination Score", visible=False)

    # Examples
    gr.Markdown("### Try these examples:")
    examples = gr.Examples(
        examples=[
            ["What is the capital of France?", True, 0.5],
            ["Who wrote Romeo and Juliet?", True, 0.5],
            ["What is machine learning?", True, 0.5],
            ["When did World War II end?", True, 0.5],
        ],
        inputs=[question, use_rag, threshold],
        label="Click an example to test"
    )

    # Connect button
    submit.click(
        fn=process,
        inputs=[question, use_rag, threshold],
        outputs=[output, score_display]
    )

    gr.Markdown("---")
    gr.Markdown(
        "**Model:** DistilBERT (96.7% accuracy on HaluEval) | **LLM:** Gemma 3-4b-it | **RAG:** Wikipedia FAISS")

# ───────────────────────────────────────────────────────────────
# LAUNCH
# ───────────────────────────────────────────────────────────────

if __name__ == "__main__":
    demo.launch(
        server_name="127.0.0.1",
        server_port=7860,
        share=False,
        debug=False
    )
