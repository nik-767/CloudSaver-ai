# AI ChatBot Setup Guide

## Overview
The CloudSaver AI ChatBot is an intelligent assistant that helps users understand their cloud bills, optimize costs, and answer billing-related questions.

## Features
- 💬 Real-time chat interface
- 🤖 Powered by NVIDIA AI (Llama 3.1 70B)
- 📊 Context-aware responses about cloud billing
- 🎯 Domain-focused (cloud costs only)
- 🚀 Fallback responses when API is unavailable

## Setup Instructions

### 1. Get NVIDIA API Key

1. Visit [NVIDIA AI Foundation](https://build.nvidia.com/)
2. Sign up or log in
3. Navigate to "API Keys" section
4. Generate a new API key

### 2. Configure Backend

Add your NVIDIA API key to the backend `.env` file:

```bash
cd backend
```

Edit `.env` file (or create it from `.env.example`):

```env
# Add this line
NVIDIA_API_KEY=nvapi-your-api-key-here
```

### 3. Restart Backend

If the backend is running, restart it to load the new API key:

```bash
# Stop current backend (Ctrl+C)
# Then restart:
.\venv\Scripts\uvicorn.exe app.main:app --reload --host 0.0.0.0 --port 8001
```

### 4. Test the ChatBot

1. Open the frontend: http://localhost:3000
2. Login to your account
3. Look for the chat button (💬) in the bottom-right corner
4. Click to open the chat interface
5. Ask a question like: "Why is my AWS bill high?"

## ChatBot Capabilities

### ✅ What it CAN help with:
- Understanding cloud bills (AWS, Azure, GCP, Render, Netlify)
- Explaining cost spikes and unusual charges
- Providing cost optimization recommendations
- Answering questions about cloud services
- Helping with budget setup and alerts
- Explaining resource usage patterns

### ❌ What it will NOT do:
- Answer off-topic questions (sports, weather, entertainment)
- Generate code unrelated to cost management
- Discuss personal or political topics
- Provide information outside cloud billing domain

## Example Conversations

**User:** "Why is my AWS bill high?"  
**Bot:** "Your AWS EC2 and S3 usage increased compared to last month. You can save costs by enabling auto-scaling and deleting idle storage buckets."

**User:** "How can I reduce my cloud costs?"  
**Bot:** Provides actionable recommendations on right-sizing, spot instances, and resource optimization.

**User:** "Who won the cricket match?"  
**Bot:** "I'm only programmed to assist with cloud billing and service-related questions."

## Fallback Mode

If NVIDIA API is not configured or unavailable, the chatbot will use built-in fallback responses based on keyword detection. While less intelligent, it still provides helpful guidance on common cloud billing topics.

## Troubleshooting

### ChatBot button doesn't appear
- Make sure you're logged in
- Check browser console for errors
- Verify frontend is running on port 3000

### "Connection error" message
- Ensure backend is running on port 8001
- Check backend logs for errors
- Verify CORS is configured correctly

### Generic/basic responses
- API key might not be configured
- Check backend logs for NVIDIA API errors
- Fallback mode is active (still functional)

## API Endpoint

The chatbot uses the following endpoint:

```
POST http://localhost:8001/api/chat
```

**Request:**
```json
{
  "message": "Why is my AWS bill high?",
  "history": [
    {"role": "assistant", "content": "Hi! How can I help?"},
    {"role": "user", "content": "Hello"}
  ]
}
```

**Response:**
```json
{
  "response": "Your AWS EC2 and S3 usage increased..."
}
```

## Customization

### Modify System Prompt
Edit `backend/app/routers/chat.py` and update the `SYSTEM_PROMPT` variable to change the bot's behavior and personality.

### Change AI Model
In `chat.py`, modify the `model` parameter in the `call_nvidia_api` function:

```python
"model": "meta/llama-3.1-70b-instruct",  # Change to different model
```

Available models: Check [NVIDIA AI Catalog](https://build.nvidia.com/explore/discover)

### Adjust Response Length
Modify `max_tokens` in the API call:

```python
"max_tokens": 500,  # Increase for longer responses
```

## Security Notes

- Never commit your `.env` file with API keys
- API keys are sensitive - keep them secure
- The chatbot doesn't store conversation history in the database
- All messages are processed in memory only

## Cost Considerations

NVIDIA AI API usage may incur costs depending on your plan:
- Check your API quota and usage at build.nvidia.com
- Monitor your API calls to stay within limits
- Consider implementing rate limiting for production use

---

**Happy chatting! 🚀**

For questions or issues, check the main README or backend logs.
