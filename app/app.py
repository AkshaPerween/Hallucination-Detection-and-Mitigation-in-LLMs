# ═══════════════════════════════════════════════════════════════
# PHASE 6: HALLUCINATION DETECTION & RAG DEMO APP (Simplified)
# ═══════════════════════════════════════════════════════════════

import warnings
import wikipedia
import faiss
from dotenv import load_dotenv
from sentence_transformers import SentenceTransformer
from transformers import AutoTokenizer, AutoModelForSequenceClassification
from google import genai
import streamlit as st
import pandas as pd
import numpy as np
import torch
import json
import os
import sys
from datetime import datetime

# Add parent directory to path
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

warnings.filterwarnings("ignore")

load_dotenv()

# ───────────────────────────────────────────────────────────────
# PAGE CONFIGURATION
# ───────────────────────────────────────────────────────────────

st.set_page_config(
    page_title="LLM Hallucination Detector",
    page_icon="🔍",
    layout="wide"
)

# Simple CSS
st.markdown("""
<style>
    .factual {
        background-color: #d4edda;
        color: #155724;
        padding: 1rem;
        border-radius: 10px;
        border-left: 5px solid #28a745;
    }
    .hallucinated {
        background-color: #f8d7da;
        color: #721c24;
        padding: 1rem;
        border-radius: 10px;
        border-left: 5px solid #dc3545;
    }
    .info-box {
        background-color: #e7f3ff;
        padding: 1rem;
        border-radius: 10px;
        border-left: 5px solid #2196f3;
        margin: 1rem 0;
    }
</style>
""", unsafe_allow_html=True)

# ───────────────────────────────────────────────────────────────
# SESSION STATE
# ───────────────────────────────────────────────────────────────

if 'history' not in st.session_state:
    st.session_state.history = []

# ───────────────────────────────────────────────────────────────
# HEADER
# ───────────────────────────────────────────────────────────────

st.title("🔍 LLM Hallucination Detection & Mitigation System")
st.markdown("*Powered by DistilBERT (96.7% accuracy) + RAG with Gemma 3-4b-it*")
st.divider()

# ───────────────────────────────────────────────────────────────
# SIDEBAR
# ───────────────────────────────────────────────────────────────

with st.sidebar:
    st.header("⚙️ Settings")

    llm_model = st.selectbox(
        "LLM Model",
        ["gemma-3-4b-it", "gemini-2.0-flash-lite"],
        help="Select the LLM to query"
    )

    use_rag = st.toggle("📚 Enable RAG", value=True,
                        help="Retrieve context from Wikipedia")

    threshold = st.slider(
        "Hallucination Threshold",
        min_value=0.0, max_value=1.0, value=0.5, step=0.05
    )

    st.divider()
    st.metric("Detector Accuracy", "96.7%")
    st.metric("Knowledge Base", "30 chunks")

    if st.button("Clear History"):
        st.session_state.history = []
        st.rerun()

# ───────────────────────────────────────────────────────────────
# LOAD MODELS (Cached)
# ───────────────────────────────────────────────────────────────


@st.cache_resource
def load_detector():
    with st.spinner("Loading detector..."):
        model_path = "./models/hallucination_detector_model"
        tokenizer = AutoTokenizer.from_pretrained(model_path)
        model = AutoModelForSequenceClassification.from_pretrained(model_path)
        model.eval()
    return tokenizer, model


@st.cache_resource
def load_embeddings():
    with st.spinner("Loading embeddings..."):
        return SentenceTransformer("sentence-transformers/all-MiniLM-L6-v2")


@st.cache_resource
def load_vectorstore():
    kb_path = "./data/knowledge_base"
    index_path = f"{kb_path}/faiss_index.bin"
    chunks_path = f"{kb_path}/chunks.npy"

    if os.path.exists(index_path) and os.path.exists(chunks_path):
        index = faiss.read_index(index_path)
        chunks = np.load(chunks_path, allow_pickle=True)
        return index, chunks
    return None, None


@st.cache_resource
def load_client():
    api_key = os.getenv("GEMINI_API_KEY")
    if api_key:
        return genai.Client(api_key=api_key)
    return None


# Load everything
tokenizer, detector = load_detector()
embedding_model = load_embeddings()
vector_index, vector_chunks = load_vectorstore()
llm_client = load_client()

# ───────────────────────────────────────────────────────────────
# HELPER FUNCTIONS
# ───────────────────────────────────────────────────────────────


def score_response(question, answer):
    if answer is None:
        return 0.5
    input_text = f"Question: {question} Answer: {answer}"
    inputs = tokenizer(input_text, return_tensors="pt",
                       truncation=True, max_length=256)
    with torch.no_grad():
        outputs = detector(**inputs)
        probs = torch.softmax(outputs.logits, dim=1)[0]
        return probs[0].item()


def retrieve_context(question, k=3):
    if vector_index is None or vector_chunks is None:
        return ""
    q_emb = embedding_model.encode([question])
    distances, indices = vector_index.search(q_emb.astype('float32'), k)
    retrieved = [vector_chunks[idx]
                 for idx in indices[0] if idx < len(vector_chunks)]
    return "\n\n".join(retrieved)


def query_llm(question, context=None):
    if llm_client is None:
        return "API key not configured"
    try:
        if context and len(context) > 100:
            prompt = f"""Answer using ONLY the provided context. If the context doesn't have the answer, say "I don't know".

Context: {context[:1000]}

Question: {question}

Answer:"""
        else:
            prompt = f"Answer in 1-2 sentences. Be factual.\n\nQuestion: {question}"

        response = llm_client.models.generate_content(
            model=llm_model, contents=prompt)
        return response.text.strip()
    except Exception as e:
        return f"Error: {e}"

# ───────────────────────────────────────────────────────────────
# MAIN INTERFACE
# ───────────────────────────────────────────────────────────────


st.subheader("💬 Ask a Question")

question = st.text_input("Enter your question:",
                         placeholder="e.g., What is machine learning?")

col1, col2, col3 = st.columns([1, 1, 2])
with col1:
    ask = st.button("🔍 Ask", type="primary", use_container_width=True)

# Example questions
st.markdown("**Quick examples:**")
ex_cols = st.columns(4)
examples = ["What is the capital of France?",
            "Who wrote Romeo and Juliet?", "What is AI?", "When did WWII end?"]
for col, ex in zip(ex_cols, examples):
    with col:
        if st.button(ex, use_container_width=True):
            question = ex
            ask = True

st.divider()

# ───────────────────────────────────────────────────────────────
# PROCESS
# ───────────────────────────────────────────────────────────────

if ask and question:
    with st.spinner("Thinking..."):
        context = retrieve_context(question) if use_rag else ""
        response = query_llm(question, context if use_rag else None)
        score = score_response(question, response)
        is_hallucination = score > threshold
        label = "HALLUCINATED" if is_hallucination else "FACTUAL"

        st.session_state.history.append({
            "time": datetime.now().strftime("%H:%M:%S"),
            "question": question,
            "response": response,
            "score": score,
            "label": label,
            "rag": use_rag
        })

    # Results
    col1, col2 = st.columns(2)

    with col1:
        st.markdown("### Response")
        st.markdown(
            f'<div class="{label.lower()}"><strong>{label}</strong><br>{response}</div>', unsafe_allow_html=True)

    with col2:
        st.markdown("### Analysis")
        st.progress(score, text=f"Hallucination Score: {score:.3f}")

        if is_hallucination:
            st.error("⚠️ This response may be a hallucination")
        else:
            st.success("✅ This response appears factual")

        if use_rag and len(context) > 100:
            st.info(f"📚 Retrieved {len(context)} chars of context")
            with st.expander("View context"):
                st.text(context[:500] + "..." if len(context)
                        > 500 else context)

# ───────────────────────────────────────────────────────────────
# HISTORY
# ───────────────────────────────────────────────────────────────

if st.session_state.history:
    st.divider()
    st.subheader("📜 History")

    df = pd.DataFrame(st.session_state.history)

    c1, c2, c3, c4 = st.columns(4)
    with c1:
        st.metric("Questions", len(df))
    with c2:
        halu_count = (df['label'] == "HALLUCINATED").sum()
        st.metric("Hallucinated", halu_count)
    with c3:
        st.metric("Avg Score", f"{df['score'].mean():.3f}")
    with c4:
        st.metric("RAG Used", df['rag'].sum())

    for _, row in df.tail(5).iterrows():
        with st.expander(f"[{row['time']}] {row['question'][:60]}..."):
            st.write(f"**Answer:** {row['response']}")
            st.write(f"**Score:** {row['score']:.3f} - **{row['label']}**")

st.divider()
st.caption(
    "Built with Streamlit | Detector: DistilBERT (96.7% accuracy) | LLM: Gemma 3-4b-it")
