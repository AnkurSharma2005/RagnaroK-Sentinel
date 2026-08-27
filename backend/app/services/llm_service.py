import os
import json
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_huggingface import HuggingFaceEmbeddings
from langchain_groq import ChatGroq
from langchain_openai import ChatOpenAI

CONFIG_PATH = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "llm_config.json")

def load_config():
    try:
        with open(CONFIG_PATH, "r") as f:
            return json.load(f)
    except FileNotFoundError:
        # Fallback config if file doesn't exist
        return {
            "active_provider": "groq",
            "providers": {
                "groq": {"model": "llama-3.3-70b-versatile", "temperature": 0.1},
                "gemini": {"model": "gemini-2.5-pro", "temperature": 0.1},
                "openai": {"model": "gpt-4o", "temperature": 0.1},
                "gemma4": {"model": "gemma-4-31b-it", "temperature": 0.1},
                "ollama": {"model": "deepseek-r1:7b", "temperature": 0.1},
                "ollama_qwen": {"model": "qwen2.5vl:7b", "temperature": 0.1}
            }
        }

def get_active_llm():
    """Returns the LLM instance dynamically based on llm_config.json"""
    config = load_config()
    provider = config.get("active_provider", "groq")
    settings = config.get("providers", {}).get(provider, {})
    
    temp = settings.get("temperature", 0.1)
    
    if provider == "groq":
        model = settings.get("model", "llama-3.3-70b-versatile")
        return ChatGroq(model=model, temperature=temp)
    
    elif provider == "gemini":
        model = settings.get("model", "gemini-2.5-pro")
        return ChatGoogleGenerativeAI(model=model, temperature=temp)
        
    elif provider == "openai":
        model = settings.get("model", "gpt-4o")
        return ChatOpenAI(model=model, temperature=temp)
        
    elif provider == "gemma4":
        model = settings.get("model", "gemma-4-31b-it")
        return ChatGoogleGenerativeAI(model=model, temperature=temp)
        
    elif provider in ("ollama", "ollama_qwen"):
        model = settings.get("model", "deepseek-r1:7b" if provider == "ollama" else "qwen2.5vl:7b")
        try:
            from langchain_ollama import ChatOllama
            return ChatOllama(model=model, temperature=temp)
        except ImportError:
            try:
                from langchain_community.chat_models import ChatOllama
                return ChatOllama(model=model, temperature=temp)
            except ImportError:
                return ChatOpenAI(
                    model=model,
                    temperature=temp,
                    api_key="ollama",
                    base_url="http://localhost:11434/v1"
                )
        
    else:
        raise ValueError(f"Unsupported LLM provider: {provider}")

def get_embeddings():
    """Returns the configured embedding model for RAG."""
    return HuggingFaceEmbeddings(
        model_name="BAAI/bge-small-en-v1.5"
    )
