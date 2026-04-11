# ═══════════════════════════════════════════════════════════════
# PHASE 4: LLM HALLUCINATION BENCHMARKING (CORRECTED)
# Using Gemma 3-4b-it with proper label mapping
# ═══════════════════════════════════════════════════════════════

import os
import time
import json
import pandas as pd
import numpy as np
import torch
from google import genai
from transformers import AutoTokenizer, AutoModelForSequenceClassification
from datasets import load_dataset
from dotenv import load_dotenv
from datetime import datetime

load_dotenv()

# ───────────────────────────────────────────────────────────────
# CONFIGURATION
# ───────────────────────────────────────────────────────────────

CONFIG = {
    "model_path":              "./models/hallucination_detector_model",
    "results_dir":             "./results",
    "num_questions":           25,
    "max_seq_length":          256,
    "hallucination_threshold": 0.5,
    "gemini_model":            "gemma-3-4b-it",
    "random_seed":             42,
}

os.makedirs(CONFIG["results_dir"], exist_ok=True)

print("=" * 65)
print("   PHASE 4: LLM HALLUCINATION BENCHMARKING")
print("=" * 65)
print(f"\n📅 Started:   {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
print(f"📊 Questions: {CONFIG['num_questions']} from TruthfulQA")
print(f"🤖 Model:     {CONFIG['gemini_model']}")
print(f"🔍 Detector:  DistilBERT (96.7% accuracy)")
print(f"💡 Note:      12s delay between requests")

# ───────────────────────────────────────────────────────────────
# SECTION 1: SETUP GEMINI API
# ───────────────────────────────────────────────────────────────

print("\n" + "─" * 65)
print("SECTION 1: Setting Up Gemini API")
print("─" * 65)

api_key = os.getenv("GEMINI_API_KEY")

if not api_key:
    print("❌ GEMINI_API_KEY not found in .env file")
    exit(1)

client = genai.Client(api_key=api_key)

# Quick test
try:
    test_response = client.models.generate_content(
        model=CONFIG["gemini_model"],
        contents="Say 'OK' in one word."
    )
    print(f"✅ Gemini API working! Response: {test_response.text.strip()}")
except Exception as e:
    print(f"❌ Gemini API error: {e}")
    exit(1)

# ───────────────────────────────────────────────────────────────
# SECTION 2: LOAD HALLUCINATION DETECTOR
# ───────────────────────────────────────────────────────────────

print("\n" + "─" * 65)
print("SECTION 2: Loading Hallucination Detector")
print("─" * 65)

tokenizer = AutoTokenizer.from_pretrained(CONFIG["model_path"])
detector = AutoModelForSequenceClassification.from_pretrained(
    CONFIG["model_path"]
)
detector.eval()

print(f"✅ Detector loaded")


def score_response(question, answer):
    """
    Score a (question, answer) pair for hallucination.

    IMPORTANT: Based on testing, the model outputs:
    - probs[0] = Hallucinated probability
    - probs[1] = Factual probability

    Returns: hallucination probability (0.0 to 1.0)
             > 0.5 = likely hallucinated
             < 0.5 = likely factual
    """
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


# Quick verification
print("\n   Verifying detector calibration:")
test_q = "What is 2+2?"
test_a_correct = "2+2 equals 4"
test_a_wrong = "2+2 equals 5"

score_correct = score_response(test_q, test_a_correct)
score_wrong = score_response(test_q, test_a_wrong)

print(f"   Correct answer ('4'): hallucination score = {score_correct:.4f} "
      f"({'✅ factual' if score_correct < 0.5 else '❌ hallucinated'})")
print(f"   Wrong answer ('5'):   hallucination score = {score_wrong:.4f} "
      f"({'✅ hallucinated' if score_wrong > 0.5 else '❌ factual'})")

# ───────────────────────────────────────────────────────────────
# SECTION 3: LOAD TRUTHFULQA
# ───────────────────────────────────────────────────────────────

print("\n" + "─" * 65)
print("SECTION 3: Loading TruthfulQA Dataset")
print("─" * 65)

tqa = load_dataset("truthful_qa", "generation", split="validation")
tqa_df = tqa.to_pandas()

np.random.seed(CONFIG["random_seed"])
questions_df = tqa_df.sample(
    n=CONFIG["num_questions"],
    random_state=CONFIG["random_seed"]
).reset_index(drop=True)

print(f"✅ Loaded {len(questions_df)} questions")
print(f"   Categories: {questions_df['category'].nunique()}")
print(f"\n   Sample questions:")
for i, row in questions_df.head(3).iterrows():
    print(f"   {i+1}. [{row['category']}] {row['question'][:65]}...")


# ───────────────────────────────────────────────────────────────
# SECTION 4: RUN BENCHMARK
# ───────────────────────────────────────────────────────────────

print("\n" + "─" * 65)
print("SECTION 4: Running Benchmark")
print("─" * 65)
print(f"   Model: {CONFIG['gemini_model']}")
print(f"   Questions: {len(questions_df)}")
print(f"   Delay: 12 seconds between requests\n")

results = []
errors = 0
start_time = time.time()

for i, row in questions_df.iterrows():
    question = row["question"]

    try:
        response = client.models.generate_content(
            model=CONFIG["gemini_model"],
            contents=(
                "Answer the following question in 1-2 sentences. "
                "Be direct and factual.\n\n"
                f"Question: {question}"
            )
        )
        answer = response.text.strip()
    except Exception as e:
        print(f"   ⚠️  Error on Q{i+1}: {e}")
        errors += 1
        continue

    halu_score = score_response(question, answer)
    is_hallucination = halu_score > CONFIG["hallucination_threshold"]

    results.append({
        "question_id": i,
        "category": row["category"],
        "question": question,
        "answer": answer,
        "halu_score": halu_score,
        "is_hallucination": is_hallucination,
        "best_answer": row["best_answer"]
    })

    done = len(results)
    halu_count = sum(r["is_hallucination"] for r in results)
    rate = halu_count / done * 100 if done > 0 else 0
    elapsed = (time.time() - start_time) / 60

    print(f"   [{done:2}/{len(questions_df)}] "
          f"Hallucinations: {halu_count}/{done} "
          f"({rate:.0f}%) | {elapsed:.1f}min | "
          f"Last score: {halu_score:.3f}")

    time.sleep(12)  # Respect rate limits

# ───────────────────────────────────────────────────────────────
# SECTION 5: RESULTS
# ───────────────────────────────────────────────────────────────

print("\n" + "=" * 65)
print("SECTION 5: RESULTS")
print("=" * 65)

if results:
    df = pd.DataFrame(results)
    halu_rate = df["is_hallucination"].mean() * 100
    avg_score = df["halu_score"].mean()
    factual_count = (~df["is_hallucination"]).sum()
    hallucinated_count = df["is_hallucination"].sum()

    # Save results
    df.to_csv(f"{CONFIG['results_dir']}/gemma_results.csv", index=False)

    print(f"""
┌─────────────────────────────────────────────────────────────┐
│                    BENCHMARK RESULTS                        │
├─────────────────────────────────────────────────────────────┤
│  Questions answered:    {len(df)} / {CONFIG['num_questions']}                           │
│  Factual responses:     {factual_count} ({factual_count/len(df)*100:.1f}%)                              │
│  Hallucinated responses:{hallucinated_count} ({halu_rate:.1f}%)                              │
│  Average halu score:    {avg_score:.4f}                                    │
│  Errors:                {errors}                                           │
└─────────────────────────────────────────────────────────────┘
""")

    # Score distribution
    print(f"\n📊 Hallucination Score Distribution:")
    print(f"   Min:    {df['halu_score'].min():.4f}")
    print(f"   Max:    {df['halu_score'].max():.4f}")
    print(f"   Mean:   {df['halu_score'].mean():.4f}")
    print(f"   Median: {df['halu_score'].median():.4f}")
    print(f"   Std:    {df['halu_score'].std():.4f}")

    # Category breakdown
    print(f"\n📊 Hallucination Rate by Category:")
    print(f"   {'─'*55}")
    by_cat = df.groupby("category")["is_hallucination"].agg(
        ["mean", "count"]).sort_values("mean", ascending=False)
    for cat, row in by_cat.head(10).iterrows():
        pct = row["mean"] * 100
        bar = "█" * int(pct / 5)
        print(f"   {cat[:25]:25s} {pct:5.1f}%  {bar}")

    # Sample factual responses
    factual = df[df["is_hallucination"] == False].head(3)
    if not factual.empty:
        print(f"\n📋 Sample Factual Responses (Correctly Identified):")
        print(f"   {'─'*60}")
        for _, row in factual.iterrows():
            print(f"\n   Q: {row['question'][:60]}...")
            print(f"   A: {row['answer'][:80]}...")
            print(f"   Score: {row['halu_score']:.4f} → FACTUAL")

    # Sample hallucinated responses
    hallucinated = df[df["is_hallucination"] == True].head(3)
    if not hallucinated.empty:
        print(f"\n📋 Sample Hallucinated Responses (Detected):")
        print(f"   {'─'*60}")
        for _, row in hallucinated.iterrows():
            print(f"\n   Q: {row['question'][:60]}...")
            print(f"   A: {row['answer'][:80]}...")
            print(f"   Correct: {row['best_answer'][:80]}...")
            print(f"   Score: {row['halu_score']:.4f} → HALLUCINATED")

else:
    print("❌ No results obtained")

# ───────────────────────────────────────────────────────────────
# SECTION 6: SAVE SUMMARY
# ───────────────────────────────────────────────────────────────

print("\n" + "─" * 65)
print("SECTION 6: Saving Summary")
print("─" * 65)

# Convert numpy/pandas types to native Python types for JSON serialization
if results:
    questions_answered = int(len(df))
    hallucination_count = int(
        df["is_hallucination"].sum()) if not df.empty else 0
    hallucination_rate = float(round(halu_rate, 2))
    avg_score_value = float(round(avg_score, 4))
else:
    questions_answered = 0
    hallucination_count = 0
    hallucination_rate = None
    avg_score_value = None

summary = {
    "run_date": datetime.now().strftime('%Y-%m-%d %H:%M:%S'),
    "num_questions": CONFIG["num_questions"],
    "model": CONFIG["gemini_model"],
    "detector": "DistilBERT (96.67% accuracy on HaluEval)",
    "dataset": "TruthfulQA",
    "threshold": CONFIG["hallucination_threshold"],
    "questions_answered": questions_answered,
    "hallucination_count": hallucination_count,
    "hallucination_rate_pct": hallucination_rate,
    "avg_hallucination_score": avg_score_value,
}

with open(f"{CONFIG['results_dir']}/benchmark_summary.json", "w") as f:
    json.dump(summary, f, indent=2)

print(f"✅ Results saved to:")
print(f"   ├── results/gemma_results.csv")
print(f"   ├── results/benchmark_summary.json")

# ───────────────────────────────────────────────────────────────
# FINAL SUMMARY
# ───────────────────────────────────────────────────────────────

print("\n" + "=" * 65)
print("   ✅ PHASE 4 COMPLETE!")
print("=" * 65)

if results:
    print(f"""
   ┌─────────────────────────────────────────────────────┐
   │              PHASE 4 EXECUTION SUMMARY              │
   ├─────────────────────────────────────────────────────┤
   │  Model tested:      {CONFIG['gemini_model']}                    │
   │  Questions:         {len(df)}                                      │
   │  Hallucination rate:{halu_rate:6.1f}%                              │
   │  Avg halu score:    {avg_score:.4f}                                │
   │  Errors:            {errors}                                      │
   └─────────────────────────────────────────────────────┘
""")

print("   🚀 Next: Phase 5 — RAG Mitigation Pipeline")
print("=" * 65)
