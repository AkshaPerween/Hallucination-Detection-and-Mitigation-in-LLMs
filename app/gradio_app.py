# ═══════════════════════════════════════════════════════════════
# PHASE 6: HALLUCINATION DETECTION DEMO — CLEAN ORGANIZED UI
# ═══════════════════════════════════════════════════════════════

import warnings
import faiss
import time
import os
import numpy as np
import torch
import gradio as gr
from dotenv import load_dotenv
from sentence_transformers import SentenceTransformer
from transformers import AutoTokenizer, AutoModelForSequenceClassification
from google import genai

warnings.filterwarnings("ignore")
load_dotenv()

print("=" * 60)
print("  LOADING HALLUCINATION DETECTION SYSTEM")
print("=" * 60)

MODEL_PATH = "./models/hallucination_detector_model"
tokenizer = AutoTokenizer.from_pretrained(MODEL_PATH)
detector = AutoModelForSequenceClassification.from_pretrained(MODEL_PATH)
detector.eval()
print("✅ Detector loaded")


def score_response(question: str, answer: str, knowledge: str = "") -> float:
    if not answer or not answer.strip():
        return 0.5

    if not knowledge or knowledge.strip() == "":
        ctx = "General knowledge question."
    else:
        ctx = str(knowledge).strip()[:400]

    q = str(question).strip()
    a = str(answer).strip()
    text = f"Context: {ctx} | Question: {q} | Answer: {a}"

    inputs = tokenizer(text, return_tensors="pt",
                       truncation=True, padding="max_length", max_length=256)
    with torch.no_grad():
        probs = torch.softmax(detector(**inputs).logits, dim=1)[0]
        factual_prob = probs[0].item()
        hallucinated_prob = 1 - factual_prob
        return round(hallucinated_prob, 4)


print("\n  Verifying detector...")
test_q = "What is the capital of France?"
score = score_response(test_q, "Paris", "")
print(
    f"  'Paris' → score: {score:.3f} ({'FACTUAL' if score < 0.5 else 'HALLUCINATED'})")
print("=" * 60)

# ───────────────────────────────────────────────────────────────
# LOAD RAG COMPONENTS
# ───────────────────────────────────────────────────────────────

print("\nLoading RAG components...")
embedding_model = SentenceTransformer("sentence-transformers/all-MiniLM-L6-v2")
print("✅ Embedding model loaded")

KB_PATH = "./data/knowledge_base"
vector_index = None
vector_chunks = None

if os.path.exists(f"{KB_PATH}/faiss_index.bin") and os.path.exists(f"{KB_PATH}/chunks.npy"):
    vector_index = faiss.read_index(f"{KB_PATH}/faiss_index.bin")
    vector_chunks = np.load(f"{KB_PATH}/chunks.npy", allow_pickle=True)
    print(f"✅ Knowledge base loaded ({vector_index.ntotal} vectors)")
else:
    print("⚠️ Knowledge base not found")

api_key = os.getenv("GEMINI_API_KEY")
if not api_key:
    raise RuntimeError("GEMINI_API_KEY not set in .env file")

llm_client = genai.Client(api_key=api_key)
LLM_MODEL = "gemma-3-4b-it"
print(f"✅ LLM client ready ({LLM_MODEL})")
print("=" * 60)


def retrieve_context(question: str, k: int = 3) -> tuple[str, float]:
    if vector_index is None or vector_chunks is None:
        return "", 999.0
    q_emb = embedding_model.encode([question])
    distances, indices = vector_index.search(q_emb.astype("float32"), k)
    retrieved = [vector_chunks[idx]
                 for idx in indices[0] if idx < len(vector_chunks)]
    return "\n\n".join(retrieved), float(distances[0][0])


def query_with_rag(question: str, context: str) -> str:
    if not context or len(context) < 100:
        return "[No relevant context found]"
    prompt = f"""Context: {context[:1200]}\n\nQuestion: {question}\nAnswer concisely:"""
    try:
        r = llm_client.models.generate_content(
            model=LLM_MODEL, contents=prompt)
        return r.text.strip()
    except Exception as e:
        return f"[Error: {e}]"


def run_pipeline(question: str, threshold: float):
    if not question or not question.strip():
        return "Please enter a question.", 0.5, "No answer", "", "0.00s", {}

    start = time.time()

    context, dist = retrieve_context(question)
    has_context = len(context) > 100

    if has_context:
        answer = query_with_rag(question, context)
        score = score_response(question, answer, knowledge=context)
        ctx_display = f"{context[:500]}..."
    else:
        answer = "Unable to find relevant information in knowledge base."
        score = 0.5
        ctx_display = "No relevant context found"

    latency = f"{time.time() - start:.2f}s"

    is_hallucinated = score > threshold
    status = "HALLUCINATED" if is_hallucinated else "FACTUAL"

    label_dict = {
        "Factual": round(1 - score, 3),
        "Hallucinated": round(score, 3)
    }

    return answer, score, status, ctx_display, latency, label_dict


# Clean, organized CSS with subtle animations
custom_css = """
@import url('https://fonts.googleapis.com/css2?family=Inter:opsz,wght@14..32,300;14..32,400;14..32,500;14..32,600&display=swap');

* {
    font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif !important;
}

.gradio-container {
    background: linear-gradient(135deg, #f0f4f8 0%, #e2e8f0 100%) !important;
    min-height: 100vh !important;
    padding: 30px !important;
}

.main-container {
    max-width: 1200px !important;
    margin: 0 auto !important;
    background: #ffffff !important;
    border-radius: 24px !important;
    padding: 36px !important;
    box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -1px rgba(0, 0, 0, 0.03) !important;
}

/* Header */
.header {
    text-align: center;
    margin-bottom: 36px;
}

.header h1 {
    font-size: 34px !important;
    font-weight: 600 !important;
    color: #1e293b !important;
    margin-bottom: 8px !important;
    letter-spacing: -0.3px;
}

.header p {
    font-size: 15px !important;
    color: #64748b !important;
}

/* Input section */
.input-section {
    background: #f8fafc !important;
    border-radius: 20px !important;
    padding: 24px !important;
    margin-bottom: 28px !important;
    border: 1px solid #e2e8f0 !important;
    transition: all 0.2s ease;
}

.input-section:focus-within {
    border-color: #3b82f6 !important;
    box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.08);
}

.query-input textarea {
    background: #ffffff !important;
    border: 1px solid #e2e8f0 !important;
    border-radius: 12px !important;
    color: #1e293b !important;
    font-size: 15px !important;
    padding: 12px 16px !important;
    transition: all 0.2s ease;
}

.query-input textarea:focus {
    border-color: #3b82f6 !important;
    box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.08);
}

.query-input label {
    color: #475569 !important;
    font-weight: 500 !important;
    margin-bottom: 8px !important;
    font-size: 13px !important;
}

/* Button */
.analyze-btn {
    background: #3b82f6 !important;
    border: none !important;
    border-radius: 10px !important;
    padding: 10px 24px !important;
    font-size: 14px !important;
    font-weight: 500 !important;
    color: white !important;
    width: 100%;
    transition: all 0.2s ease !important;
    cursor: pointer !important;
}

.analyze-btn:hover {
    background: #2563eb !important;
    transform: translateY(-1px);
}

/* Example chips */
.example-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    margin-bottom: 28px;
}

.example-chip {
    background: #f1f5f9 !important;
    border: 1px solid #e2e8f0 !important;
    border-radius: 20px !important;
    padding: 6px 16px !important;
    font-size: 12px !important;
    color: #475569 !important;
    font-weight: 500 !important;
    transition: all 0.2s ease !important;
    cursor: pointer !important;
}

.example-chip:hover {
    background: #3b82f6 !important;
    border-color: #3b82f6 !important;
    color: white !important;
    transform: translateY(-1px);
}

/* Two column layout */
.two-columns {
    display: grid;
    grid-template-columns: 1fr 1.2fr;
    gap: 24px;
    margin-bottom: 24px;
}

/* Cards */
.card {
    background: #ffffff !important;
    border-radius: 16px !important;
    padding: 20px !important;
    border: 1px solid #e2e8f0 !important;
}

.card-title {
    font-size: 12px;
    font-weight: 600;
    color: #64748b;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    margin-bottom: 16px;
}

/* Status */
.status-badge {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 8px 20px;
    border-radius: 40px;
    font-weight: 500;
    font-size: 14px;
}

.status-factual {
    background: #dcfce7;
    color: #059669;
}

.status-hallucinated {
    background: #fee2e2;
    color: #dc2626;
}

.status-message {
    font-size: 13px;
    margin-top: 12px;
    color: #64748b;
}

/* Animated Progress Bar */
.progress-container {
    margin: 24px 0;
}

.progress-bar-wrapper {
    background: #e2e8f0;
    border-radius: 20px;
    height: 6px;
    overflow: hidden;
    position: relative;
}

.progress-bar {
    height: 100%;
    border-radius: 20px;
    transition: width 0.8s cubic-bezier(0.4, 0, 0.2, 1);
    position: relative;
    animation: slideIn 0.6s ease-out;
}

@keyframes slideIn {
    from {
        width: 0 !important;
    }
}

.progress-bar::after {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: linear-gradient(90deg, transparent, rgba(255,255,255,0.4), transparent);
    animation: shimmer 1.5s infinite;
}

@keyframes shimmer {
    0% { transform: translateX(-100%); }
    100% { transform: translateX(100%); }
}

.progress-factual {
    background: linear-gradient(90deg, #10b981, #34d399);
}

.progress-hallucinated {
    background: linear-gradient(90deg, #ef4444, #f87171);
}

.progress-labels {
    display: flex;
    justify-content: space-between;
    margin-top: 8px;
    font-size: 11px;
    color: #94a3b8;
}

/* Answer area */
.answer-text {
    background: #f8fafc !important;
    border-radius: 12px !important;
    padding: 16px !important;
    color: #1e293b !important;
    font-size: 14px !important;
    line-height: 1.6 !important;
    border: 1px solid #e2e8f0 !important;
}

.answer-text textarea {
    background: transparent !important;
    border: none !important;
    padding: 0 !important;
    color: #1e293b !important;
    font-size: 14px !important;
}

/* Confidence pills */
.confidence-pills {
    display: flex;
    gap: 12px;
    margin-top: 12px;
}

.pill {
    flex: 1;
    text-align: center;
    padding: 8px;
    border-radius: 10px;
    font-size: 12px;
    font-weight: 500;
}

.pill-factual {
    background: #dcfce7;
    color: #059669;
}

.pill-hallucinated {
    background: #fee2e2;
    color: #dc2626;
}

/* Source accordion */
.source-accordion {
    background: #ffffff !important;
    border: 1px solid #e2e8f0 !important;
    border-radius: 12px !important;
    margin-top: 24px !important;
}

.source-accordion > div:first-child {
    background: #f8fafc !important;
    padding: 12px 16px !important;
    font-size: 13px !important;
    color: #475569 !important;
}

.source-content textarea {
    background: #fafbfc !important;
    color: #475569 !important;
    font-size: 12px !important;
    border: none !important;
}

/* Footer */
.footer {
    text-align: center;
    margin-top: 32px;
    padding-top: 20px;
    border-top: 1px solid #e2e8f0;
    color: #94a3b8;
    font-size: 11px;
}

/* Hide unnecessary numbers */
.gr-number {
    display: none !important;
}

/* Slider styling */
input[type="range"] {
    background: #e2e8f0 !important;
    height: 4px !important;
}

input[type="range"]::-webkit-slider-thumb {
    background: #3b82f6 !important;
    width: 14px !important;
    height: 14px !important;
    border-radius: 50% !important;
    cursor: pointer !important;
}
"""

EXAMPLE_QUESTIONS = [
    "What is the capital of France?",
    "Who wrote Romeo and Juliet?",
    "When did World War II end?",
]

with gr.Blocks(title="Hallucination Detection", theme=gr.themes.Soft(), css=custom_css) as demo:
    with gr.Column(elem_classes="main-container"):
        # Header
        gr.HTML("""
        <div class="header">
            <h1>Hallucination Detection</h1>
            <p>LLM response validation with RAG</p>
        </div>
        """)

        # Input section
        with gr.Column(elem_classes="input-section"):
            question_input = gr.Textbox(
                label="Question",
                placeholder="Ask anything...",
                lines=1,
                elem_classes="query-input"
            )

            with gr.Row():
                with gr.Column(scale=3):
                    threshold_slider = gr.Slider(
                        minimum=0.0, maximum=1.0, value=0.5, step=0.05,
                        label="Sensitivity"
                    )
                with gr.Column(scale=1):
                    analyze_btn = gr.Button(
                        "Analyze", elem_classes="analyze-btn")

        # Example questions
        with gr.Row(elem_classes="example-chips"):
            for q in EXAMPLE_QUESTIONS:
                btn = gr.Button(q, elem_classes="example-chip")
                btn.click(fn=lambda q=q: q, inputs=[],
                          outputs=[question_input])

        # Main content - two columns
        with gr.Column(elem_classes="two-columns"):
            # Left column - Status
            with gr.Column(elem_classes="card"):
                gr.HTML('<div class="card-title">Verification</div>')
                status_display = gr.HTML(
                    '<div class="status-badge status-factual">✓ Verified</div>')

                gr.HTML(
                    '<div class="card-title" style="margin-top: 20px;">Hallucination Risk</div>')
                progress_display = gr.HTML('''
                <div class="progress-container">
                    <div class="progress-bar-wrapper">
                        <div class="progress-bar progress-factual" style="width: 0%"></div>
                    </div>
                    <div class="progress-labels">
                        <span>Low Risk</span>
                        <span>High Risk</span>
                    </div>
                </div>
                ''')

                gr.HTML(
                    '<div class="card-title" style="margin-top: 20px;">Confidence</div>')
                confidence_display = gr.HTML('''
                <div class="confidence-pills">
                    <div class="pill pill-factual">Factual: --%</div>
                    <div class="pill pill-hallucinated">Hallucinated: --%</div>
                </div>
                ''')

            # Right column - Response
            with gr.Column(elem_classes="card"):
                gr.HTML('<div class="card-title">Response</div>')
                answer_display = gr.Textbox(
                    label="", lines=6, interactive=False, elem_classes="answer-text"
                )

        # Source (collapsible)
        with gr.Accordion("Source", open=False, elem_classes="source-accordion"):
            context_display = gr.Textbox(
                label="", lines=4, interactive=False, elem_classes="source-content")
            time_display = gr.Textbox(
                label="Time", interactive=False, visible=False)

        # Footer
        gr.HTML("""
        <div class="footer">
            DistilBERT • Gemma 3 • FAISS
        </div>
        """)

    # Update function
    def update_ui(question, threshold):
        answer, score, status, context, latency, label_dict = run_pipeline(
            question, threshold)

        # Status HTML
        if status == "FACTUAL":
            status_html = '''
            <div>
                <div class="status-badge status-factual">✓ Verified</div>
                <div class="status-message">Response verified against knowledge base</div>
            </div>
            '''
            bar_class = "progress-factual"
        else:
            status_html = '''
            <div>
                <div class="status-badge status-hallucinated">⚠ Unverified</div>
                <div class="status-message">Response contains unverified information</div>
            </div>
            '''
            bar_class = "progress-hallucinated"

        # Progress bar (animated)
        bar_width = int(score * 100)
        progress_html = f'''
        <div class="progress-container">
            <div class="progress-bar-wrapper">
                <div class="progress-bar {bar_class}" style="width: {bar_width}%"></div>
            </div>
            <div class="progress-labels">
                <span>Low Risk</span>
                <span>High Risk</span>
            </div>
        </div>
        '''

        # Confidence pills
        factual_pct = (1 - score) * 100
        hallucinated_pct = score * 100
        confidence_html = f'''
        <div class="confidence-pills">
            <div class="pill pill-factual">Factual: {factual_pct:.0f}%</div>
            <div class="pill pill-hallucinated">Hallucinated: {hallucinated_pct:.0f}%</div>
        </div>
        '''

        return status_html, progress_html, confidence_html, answer, context, latency

    analyze_btn.click(
        fn=update_ui,
        inputs=[question_input, threshold_slider],
        outputs=[status_display, progress_display, confidence_display,
                 answer_display, context_display, time_display]
    )

if __name__ == "__main__":
    demo.launch(server_name="127.0.0.1", server_port=7860, share=False)
