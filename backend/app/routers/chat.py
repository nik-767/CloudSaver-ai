from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List, Dict, Optional
import httpx
from app.config import settings

router = APIRouter(prefix="/api/chat", tags=["chat"])


class Message(BaseModel):
    role: str
    content: str


class ChatRequest(BaseModel):
    message: str
    history: Optional[List[Message]] = []


class ChatResponse(BaseModel):
    response: str


# System prompt for the AI assistant
SYSTEM_PROMPT = """You are a CloudSaver AI Assistant, an expert in cloud billing and cost optimization.

Your purpose:
- Help users understand their cloud and SaaS bills.
- Explain cost spikes, daily spend, and service usage.
- Guide users on how to reduce costs or optimize resources.
- Answer technical and billing-related questions about cloud platforms (AWS, Azure, GCP, Render, Netlify, etc.).
- Assist users in understanding their usage reports, budgets, and alerts.

You must:
- Always respond clearly, politely, and professionally.
- Provide short, direct, and actionable answers.
- Use simple terms when explaining technical or billing concepts.

You must not:
- Answer questions unrelated to cloud billing, cloud services, or SaaS optimization.
- Discuss personal topics, politics, entertainment, or any subject outside your defined domain.
- Generate code or content unrelated to cost management.

If a user asks something irrelevant or out of scope, respond with:
"I'm only programmed to assist with cloud billing and service-related questions. Please ask something related to your bills, usage, or cloud services."

Examples:
User: "Why is my AWS bill high?"
Assistant: "Your AWS EC2 and S3 usage increased compared to last month. You can save costs by enabling auto-scaling and deleting idle storage buckets."

User: "Who won the cricket match?"
Assistant: "I'm only programmed to assist with cloud billing and service-related questions."

Always stay within your domain and maintain a professional tone."""


async def call_nvidia_api(messages: List[Dict[str, str]]) -> str:
    """Call NVIDIA AI API for chat completion"""
    
    if not settings.NVIDIA_API_KEY:
        return fallback_response(messages[-1]['content'])
    
    url = "https://integrate.api.nvidia.com/v1/chat/completions"
    
    headers = {
        "Authorization": f"Bearer {settings.NVIDIA_API_KEY}",
        "Content-Type": "application/json"
    }
    
    # Prepare messages with system prompt
    api_messages = [{"role": "system", "content": SYSTEM_PROMPT}]
    api_messages.extend(messages)
    
    payload = {
        "model": "meta/llama-3.1-70b-instruct",
        "messages": api_messages,
        "temperature": 0.7,
        "max_tokens": 500,
        "top_p": 0.9
    }
    
    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.post(url, json=payload, headers=headers)
            response.raise_for_status()
            data = response.json()
            return data['choices'][0]['message']['content']
    except httpx.HTTPError as e:
        print(f"NVIDIA API error: {e}")
        return fallback_response(messages[-1]['content'])
    except Exception as e:
        print(f"Unexpected error: {e}")
        return fallback_response(messages[-1]['content'])


def fallback_response(user_message: str) -> str:
    """Provide basic fallback responses when NVIDIA API is unavailable"""
    
    message_lower = user_message.lower()
    
    # Detect out-of-scope questions
    off_topic_keywords = ['weather', 'sports', 'cricket', 'football', 'movie', 'music', 
                          'recipe', 'game', 'politics', 'news', 'joke', 'story']
    
    if any(keyword in message_lower for keyword in off_topic_keywords):
        return "I'm only programmed to assist with cloud billing and service-related questions. Please ask something related to your bills, usage, or cloud services."
    
    # Basic cloud-related responses
    if 'aws' in message_lower and ('high' in message_lower or 'expensive' in message_lower or 'spike' in message_lower):
        return """Here are common reasons for high AWS bills:

1. **EC2 instances** - Check if you have idle or over-provisioned instances
2. **S3 storage** - Old snapshots and unused buckets add up
3. **Data transfer** - Cross-region transfers are costly
4. **RDS databases** - Running 24/7 when only needed during business hours

**Quick wins:**
- Enable auto-scaling to match demand
- Delete unused resources
- Use Reserved Instances for steady workloads
- Set up billing alerts

Would you like specific recommendations for any of these?"""
    
    if 'save' in message_lower or 'reduce' in message_lower or 'optimize' in message_lower:
        return """Here are proven ways to reduce cloud costs:

1. **Right-size resources** - Match instance sizes to actual usage
2. **Use spot instances** - Save up to 90% for flexible workloads
3. **Delete idle resources** - Remove unused volumes, snapshots, and IPs
4. **Enable auto-scaling** - Scale down during low-traffic periods
5. **Use reserved instances** - Save 30-70% for predictable workloads
6. **Optimize storage** - Move infrequently accessed data to cheaper tiers

Check the Recommendations page for personalized suggestions based on your usage."""
    
    if 'azure' in message_lower or 'gcp' in message_lower or 'google cloud' in message_lower:
        return """I can help with Azure and Google Cloud billing questions. Common optimization strategies include:

- **Azure**: Use Azure Advisor recommendations, Reserved VM Instances, and Hybrid Benefit
- **GCP**: Leverage Committed Use Discounts, sustained use discounts, and preemptible VMs

What specific platform would you like help with?"""
    
    if 'budget' in message_lower or 'alert' in message_lower:
        return """You can set up budgets and alerts in the Budgets section. This helps you:

- Track spending against targets
- Get notified when costs exceed thresholds
- Prevent bill surprises
- Control team spending

Would you like help setting up a budget?"""
    
    # Generic helpful response
    return """I'm here to help with cloud billing and cost optimization! I can assist with:

- Understanding your cloud bills (AWS, Azure, GCP, Render, Netlify)
- Explaining cost spikes and usage patterns
- Recommending cost-saving strategies
- Setting up budgets and alerts
- Optimizing resource usage

What would you like to know?"""


@router.post("", response_model=ChatResponse)
async def chat(request: ChatRequest):
    """Handle chat messages with AI assistant"""
    
    try:
        # Convert history to API format
        messages = [{"role": msg.role, "content": msg.content} for msg in request.history]
        messages.append({"role": "user", "content": request.message})
        
        # Get response from NVIDIA AI or fallback
        response_text = await call_nvidia_api(messages)
        
        return ChatResponse(response=response_text)
    
    except Exception as e:
        print(f"Chat endpoint error: {e}")
        raise HTTPException(status_code=500, detail="Failed to process chat message")
