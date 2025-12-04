import torch
from torchvision import models, transforms
from PIL import Image
import io

# Load pre-trained ResNet18 model
# We use the 'default' weights (ImageNet)
weights = models.ResNet18_Weights.DEFAULT
model = models.resnet18(weights=weights)
model.eval()

# Define image transformations
preprocess = transforms.Compose([
    transforms.Resize(256),
    transforms.CenterCrop(224),
    transforms.ToTensor(),
    transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225]),
])

# Load ImageNet class labels
with open("imagenet_classes.txt", "r") as f:
    categories = [s.strip() for s in f.readlines()]

def predict_disaster(image_bytes):
    try:
        image = Image.open(io.BytesIO(image_bytes)).convert('RGB')
        input_tensor = preprocess(image)
        input_batch = input_tensor.unsqueeze(0) # Create a mini-batch as expected by the model

        with torch.no_grad():
            output = model(input_batch)

        # Tensor of shape 1000, with confidence scores over Imagenet's 1000 classes
        probabilities = torch.nn.functional.softmax(output[0], dim=0)

        # Get top 3 categories
        top3_prob, top3_catid = torch.topk(probabilities, 3)
        
        results = []
        for i in range(top3_prob.size(0)):
            results.append({
                "category": categories[top3_catid[i]],
                "confidence": round(top3_prob[i].item() * 100, 2)
            })

        # Simple heuristic to map ImageNet classes to "Disasters"
        # This is a mock logic because ImageNet doesn't have specific "Disaster" classes like "Wildfire" directly in top 1 usually
        # But it has 'fire', 'volcano', 'flood' related terms.
        
        primary_detection = results[0]["category"]
        disaster_type = "Unknown"
        recommendation = "Stay safe and monitor alerts."

        if "fire" in primary_detection.lower() or "flame" in primary_detection.lower() or "volcano" in primary_detection.lower():
            disaster_type = "Fire"
            recommendation = "Evacuate immediately. Avoid smoke."
        elif "water" in primary_detection.lower() or "flood" in primary_detection.lower() or "dam" in primary_detection.lower() or "lakeside" in primary_detection.lower():
            disaster_type = "Flood"
            recommendation = "Move to higher ground. Do not walk through water."
        elif "rubble" in primary_detection.lower() or "ruin" in primary_detection.lower():
            disaster_type = "Earthquake/Collapse"
            recommendation = "Drop, Cover, and Hold On."
        
        return {
            "type": disaster_type,
            "raw_detection": primary_detection,
            "confidence": f"{results[0]['confidence']}%",
            "recommendation": recommendation
        }

    except Exception as e:
        print(f"Error in prediction: {e}")
        return {"error": str(e)}
