import os
from typing import List
from langchain_core.documents import Document
from langchain_community.vectorstores import FAISS
from langchain_text_splitters import RecursiveCharacterTextSplitter
from app.services.storage_service import load_rag_documents
from app.services.llm_service import get_embeddings

FAISS_INDEX_PATH = "data/faiss_index"

def chunk_documents(documents: List[Document]) -> List[Document]:
    """
    Chunks the regulatory documents using regulatory-aware separators.
    """
    text_splitter = RecursiveCharacterTextSplitter(
        separators=["\n\n", "\n", ". ", ", ", " "],
        chunk_size=800,
        chunk_overlap=150,
        length_function=len,
    )
    
    # Split documents and attach a chunk index to metadata
    chunked_docs = []
    for doc in documents:
        chunks = text_splitter.split_documents([doc])
        for i, chunk in enumerate(chunks):
            # Make a copy of metadata to avoid modifying the original
            chunk_metadata = chunk.metadata.copy()
            chunk_metadata["chunk_index"] = i
            chunk.metadata = chunk_metadata
            chunked_docs.append(chunk)
            
    return chunked_docs

def build_vector_store(held_out_count: int = 10, max_docs: int = None):
    """
    Main orchestration function to build the RAG Vector Store.
    1. Loads historical circulars from SQLite.
    2. Chunks them.
    3. Embeds and saves to FAISS locally (fast, no rate limits).
    """
    print("Loading documents from SQLite cache...")
    documents = load_rag_documents(held_out_count=held_out_count, max_docs=max_docs)
    print(f"Loaded {len(documents)} circulars for RAG base.")
    
    if not documents:
        print("No documents found to index.")
        return
        
    print("Chunking documents...")
    chunked_docs = chunk_documents(documents)
    total_chunks = len(chunked_docs)
    print(f"Created {total_chunks} chunks.")
    
    print(f"Initializing embeddings and processing {total_chunks} chunks locally...")
    embeddings = get_embeddings()
    
    vectorstore = FAISS.from_documents(chunked_docs, embeddings)
    
    print(f"\nSaving vector store to {FAISS_INDEX_PATH}...")
    os.makedirs(FAISS_INDEX_PATH, exist_ok=True)
    vectorstore.save_local(FAISS_INDEX_PATH)
    print("✅ Vector store built successfully!")

def get_retriever(search_type: str = "similarity", k: int = 5):
    """
    Returns a configured FAISS retriever for Step 3.
    """
    if not os.path.exists(FAISS_INDEX_PATH):
        raise FileNotFoundError(f"FAISS index not found at {FAISS_INDEX_PATH}. Run build_rag.py first.")
        
    embeddings = get_embeddings()
    vectorstore = FAISS.load_local(
        FAISS_INDEX_PATH, 
        embeddings, 
        allow_dangerous_deserialization=True # Required by LangChain FAISS for local loading
    )
    
    return vectorstore.as_retriever(search_type=search_type, search_kwargs={"k": k})
