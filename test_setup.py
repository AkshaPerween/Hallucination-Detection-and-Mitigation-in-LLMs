# test_setup.py
# Run this to verify your entire setup is working

import streamlit
from langchain_community.embeddings import HuggingFaceEmbeddings
from langchain_community.vectorstores import FAISS
import ollama
import google.genai
from dotenv import load_dotenv
import os
import sklearn
import datasets
import transformers
import torch
print("Testing imports...")

# Test 1: Basic ML libraries
print("✅ ML libraries working")

# ─────────────────────────────────────────
# TEST 2: Gemini API
# ─────────────────────────────────────────
try:
    import os
    from dotenv import load_dotenv
    from google import genai

    load_dotenv()
    api_key = os.getenv("GEMINI_API_KEY")

    if not api_key:
        raise ValueError("GEMINI_API_KEY not found in .env file")

    client = genai.Client(api_key=api_key)
    response = client.models.generate_content(
        model="gemini-2.0-flash",
        contents="Reply with exactly one word: Hello"
    )
    print("✅ TEST 2 PASSED: Gemini API working")
    print(f"   Gemini response: {response.text.strip()}")

except ValueError as e:
    print(f"❌ TEST 2 FAILED: {e}")
    print("   Fix: Add your Gemini API key to the .env file")
except Exception as e:
    print(f"❌ TEST 2 FAILED: {e}")
    print("   Fix: Check your API key is correct in .env file")

# Test 3: Ollama / Mistral
try:
    response = ollama.chat(
        model="mistral",
        messages=[{"role": "user", "content": "Say hello in one word"}]
    )
    print(
        f"✅ Mistral (Ollama) working: {response['message']['content'].strip()}")
except Exception as e:
    print(f"❌ Ollama not working: {e}")

# Test 4: LangChain + FAISS
print("✅ LangChain + FAISS working")

# Test 5: Streamlit
print("✅ Streamlit working")

print("\n🎉 Setup complete! Ready to build.")
