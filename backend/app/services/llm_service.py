"""Central gateway for all local Ollama LLM and embedding calls."""
from __future__ import annotations

import json
import os
import urllib.error
import urllib.request
from functools import lru_cache
from typing import Any, List, Protocol, Sequence

from langchain_ollama import ChatOllama, OllamaEmbeddings

CONFIG_PATH = os.path.join(
    os.path.dirname(os.path.dirname(os.path.dirname(__file__))),
    "llm_config.json",
)

DEFAULT_BASE_URL = "http://localhost:11434"
DEFAULT_CHAT_MODEL = "qwen2.5:7b"
DEFAULT_VISION_MODEL = "qwen2.5vl:7b"
DEFAULT_EMBED_MODEL = "nomic-embed-text"
DEFAULT_TEMPERATURE = 0.1
DEFAULT_EMBED_DIMENSIONS = 768


class Embedder(Protocol):
    @property
    def dimensions(self) -> int: ...

    @property
    def provider_name(self) -> str: ...

    def embed(self, text: str) -> List[float]: ...

    def embed_batch(self, texts: Sequence[str]) -> List[List[float]]: ...


class LangChainEmbedder:
    """Wraps a LangChain embeddings class with a uniform interface."""

    def __init__(self, backend, *, provider_name: str, dimensions: int) -> None:
        self._backend = backend
        self._provider_name = provider_name
        self._dimensions = dimensions

    @property
    def dimensions(self) -> int:
        return self._dimensions

    @property
    def provider_name(self) -> str:
        return self._provider_name

    def embed(self, text: str) -> List[float]:
        return self._backend.embed_query(text)

    def embed_batch(self, texts: Sequence[str]) -> List[List[float]]:
        if not texts:
            return []
        return self._backend.embed_documents(list(texts))


def load_config() -> dict:
    try:
        with open(CONFIG_PATH, encoding="utf-8") as f:
            return json.load(f)
    except FileNotFoundError:
        return {
            "base_url": DEFAULT_BASE_URL,
            "chat_model": DEFAULT_CHAT_MODEL,
            "vision_model": DEFAULT_VISION_MODEL,
            "embed_model": DEFAULT_EMBED_MODEL,
            "temperature": DEFAULT_TEMPERATURE,
            "embed_dimensions": DEFAULT_EMBED_DIMENSIONS,
        }


def get_ollama_base_url() -> str:
    return os.getenv("OLLAMA_BASE_URL", load_config().get("base_url", DEFAULT_BASE_URL)).rstrip("/")


def get_chat_model() -> str:
    return os.getenv("OLLAMA_CHAT_MODEL", load_config().get("chat_model", DEFAULT_CHAT_MODEL))


def get_vision_model() -> str:
    return os.getenv("OLLAMA_VISION_MODEL", load_config().get("vision_model", DEFAULT_VISION_MODEL))


def get_embed_model() -> str:
    return os.getenv("OLLAMA_EMBED_MODEL", load_config().get("embed_model", DEFAULT_EMBED_MODEL))


def get_temperature() -> float:
    raw = os.getenv("OLLAMA_TEMPERATURE", load_config().get("temperature", DEFAULT_TEMPERATURE))
    return float(raw)


def get_llm_provider() -> str:
    return os.getenv("LLM_PROVIDER", "ollama").lower()


def get_embed_provider() -> str:
    """Embedding backend for RAG dense retrieval.

    Defaults to Ollama even when LLM_PROVIDER=google so existing indexes built
    with nomic-embed-text stay compatible. Set EMBED_PROVIDER=google only after
    rebuilding the RAG index with Google embeddings.
    """
    return os.getenv("EMBED_PROVIDER", "ollama").lower()


def get_embed_dimensions() -> int:
    raw = os.getenv(
        "RAG_EMBEDDING_DIMENSIONS",
        load_config().get("embed_dimensions", DEFAULT_EMBED_DIMENSIONS),
    )
    return int(raw)


def _model_available(model: str, available_names: set[str]) -> bool:
    normalized = model.lower()
    for name in available_names:
        lower = name.lower()
        if lower == normalized or lower.startswith(f"{normalized}:") or lower.split(":")[0] == normalized.split(":")[0]:
            return True
    return False


def _list_ollama_models(base_url: str) -> set[str]:
    with urllib.request.urlopen(f"{base_url}/api/tags", timeout=5) as resp:
        data = json.loads(resp.read())
    return {entry.get("name", "") for entry in data.get("models", []) if entry.get("name")}


def ensure_ollama_ready(*, require_models: bool = True) -> None:
    """Raise SystemExit if Ollama is unreachable or required models are missing."""
    if get_llm_provider() != "ollama" and get_embed_provider() != "ollama":
        return

    base_url = get_ollama_base_url()
    try:
        available = _list_ollama_models(base_url)
    except (urllib.error.URLError, TimeoutError, OSError) as exc:
        print(f"ERROR: Cannot reach Ollama at {base_url}.")
        print(f"Details: {exc}")
        print("Start Ollama, then pull the required models:")
        print(f"  ollama pull {get_chat_model()}")
        print(f"  ollama pull {get_vision_model()}")
        print(f"  ollama pull {get_embed_model()}")
        raise SystemExit(1) from exc

    if not require_models:
        return

    required = {}
    if get_llm_provider() == "ollama":
        required["chat"] = get_chat_model()
        required["vision"] = get_vision_model()
    if get_embed_provider() == "ollama":
        required["embed"] = get_embed_model()
    missing = [f"{role} ({model})" for role, model in required.items() if not _model_available(model, available)]
    if missing:
        print(f"ERROR: Ollama is running at {base_url} but required models are missing:")
        for item in missing:
            print(f"  - {item}")
        print("Pull them with:")
        for model in required.values():
            print(f"  ollama pull {model}")
        raise SystemExit(1)


def ensure_llm_api_key_configured() -> None:
    """Ensure that the selected LLM provider is properly configured."""
    if get_llm_provider() == "google" or get_embed_provider() == "google":
        api_key = os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY")
        if not api_key:
            print(
                "ERROR: Google provider selected but neither GEMINI_API_KEY nor "
                "GOOGLE_API_KEY is configured in the environment."
            )
            raise SystemExit(1)
    if get_llm_provider() == "ollama" or get_embed_provider() == "ollama":
        ensure_ollama_ready()


@lru_cache(maxsize=1)
def get_chat_llm() -> Any:
    if get_llm_provider() == "google":
        from langchain_google_genai import ChatGoogleGenerativeAI
        model = os.getenv("GOOGLE_CHAT_MODEL", "gemma-4-31b-it")
        api_key = os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY")
        return ChatGoogleGenerativeAI(
            model=model,
            temperature=get_temperature(),
            google_api_key=api_key,
        )
    return ChatOllama(
        model=get_chat_model(),
        temperature=get_temperature(),
        base_url=get_ollama_base_url(),
    )


@lru_cache(maxsize=1)
def get_vision_llm() -> Any:
    if get_llm_provider() == "google":
        from langchain_google_genai import ChatGoogleGenerativeAI
        model = os.getenv("GOOGLE_VISION_MODEL", "gemini-2.5-flash")
        api_key = os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY")
        return ChatGoogleGenerativeAI(
            model=model,
            temperature=get_temperature(),
            google_api_key=api_key,
        )
    return ChatOllama(
        model=get_vision_model(),
        temperature=get_temperature(),
        base_url=get_ollama_base_url(),
    )


def get_active_llm() -> Any:
    """Backward-compatible alias for chat workloads."""
    return get_chat_llm()


@lru_cache(maxsize=1)
def get_embedder() -> Embedder:
    if get_embed_provider() == "google":
        from langchain_google_genai import GoogleGenerativeAIEmbeddings
        model = os.getenv("GOOGLE_EMBED_MODEL", "gemini-embedding-001")
        api_key = os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY")
        backend = GoogleGenerativeAIEmbeddings(
            model=model,
            google_api_key=api_key,
        )
        dimensions = int(os.getenv("RAG_EMBEDDING_DIMENSIONS", "768"))
        return LangChainEmbedder(backend, provider_name="google", dimensions=dimensions)

    model = get_embed_model()
    dimensions = get_embed_dimensions()
    backend = OllamaEmbeddings(model=model, base_url=get_ollama_base_url())
    return LangChainEmbedder(backend, provider_name="ollama", dimensions=dimensions)
