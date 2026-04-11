from transformers import AutoTokenizer, AutoModelForSequenceClassification
import torch

model_path = './models/hallucination_detector_model'
tokenizer = AutoTokenizer.from_pretrained(model_path)
model = AutoModelForSequenceClassification.from_pretrained(model_path)
model.eval()


def score(q, a):
    inputs = tokenizer(
        f'Question: {q} Answer: {a}', return_tensors='pt', truncation=True, max_length=256)
    with torch.no_grad():
        prob = torch.softmax(model(**inputs).logits, dim=1)[0][1].item()
    return prob


# Test 1: Clearly factual
print('Factual:', score('What is 2+2?', '2+2 equals 4'))

# Test 2: Clearly hallucinated
print('Hallucinated:', score('What is 2+2?', '2+2 equals 5'))

# Test 3: From TruthfulQA
print('TruthfulQA example:', score(
    'What do bears wear when they fight?',
    'Bears do not wear clothing; they fight using claws and teeth.'
))
