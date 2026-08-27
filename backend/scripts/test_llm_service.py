import os
import sys
from dotenv import load_dotenv

# Ensure we can import from app
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.services.llm_service import load_config, get_active_llm, get_embeddings

def test_load_config():
    print("Testing load_config()...")
    config = load_config()
    print("Configuration loaded successfully:")
    print(f"  Active Provider: {config.get('active_provider')}")
    print(f"  Available Providers: {list(config.get('providers', {}).keys())}")
    print("---")

def test_get_active_llm():
    print("Testing get_active_llm()...")
    load_dotenv() # Make sure env vars like GROQ_API_KEY are loaded
    
    try:
        llm = get_active_llm()
        print(f"Successfully instantiated LLM: {type(llm).__name__}")
        
        # Test a simple invocation if we have an API key or it's a local model
        print("Testing a simple prompt: 'Say hello in one word'")
        response = llm.invoke("Say hello in one word")
        
        content = response.content
        if isinstance(content, list):
            # Extract text from blocks if it's a multimodal list
            content = " ".join([block.get("text", "") if isinstance(block, dict) else str(block) for block in content])
            
        print(f"LLM Response: {content.strip()}")
        
    except Exception as e:
        print(f"Failed to instantiate or invoke LLM: {e}")
    print("---")

def test_get_embeddings():
    print("Testing get_embeddings()...")
    try:
        embeddings = get_embeddings()
        print(f"Successfully instantiated Embeddings: {type(embeddings).__name__}")
        
        print("Testing embedding a sample text: 'Hello, World!'")
        vector = embeddings.embed_query("Hello, World!")
        print(f"Successfully generated embedding vector of length: {len(vector)}")
    except Exception as e:
        print(f"Failed to instantiate or invoke Embeddings: {e}")
    print("---")

if __name__ == "__main__":
    print("Starting llm_service.py tests...\n")
    test_load_config()
    test_get_active_llm()
    test_get_embeddings()
    print("Tests finished.")
