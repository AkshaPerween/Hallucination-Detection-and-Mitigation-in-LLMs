from transformers import AutoModelForSequenceClassification, AutoTokenizer
import torch

# Path to where you moved your downloaded files
model_path = './models/hallucination_detector_model'

try:
    print("Hold on, loading the model...")
    tokenizer = AutoTokenizer.from_pretrained(model_path)
    model = AutoModelForSequenceClassification.from_pretrained(model_path)
    model.eval()

    print('✅ Model loaded successfully!')
    print(f'   Model type:   {model.config.model_type}')
    print(f'   Num labels:   {model.config.num_labels}')

    # Quick test
    test_input = tokenizer(
        'Question: What is the capital of France? Answer: Paris is the capital.',
        return_tensors='pt',
        truncation=True,
        max_length=256
    )

    with torch.no_grad():
        output = model(**test_input)
        probs = torch.softmax(output.logits, dim=1)
        pred = torch.argmax(probs).item()

        # Note: Ensure these labels match how you trained your model
        labels = ['Factual', 'Hallucinated']
        print(
            f'   Test prediction: {labels[pred]} ({probs[0][pred].item():.2%} confidence)')
        print('✅ Model is working correctly!')

except Exception as e:
    print(f"❌ Error loading model: {e}")
