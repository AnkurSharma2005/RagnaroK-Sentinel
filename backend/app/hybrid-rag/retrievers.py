"""Simple retrievers for dense, sparse and metadata retrieval.

This module contains small, dependency-free implementations suitable for
development and testing. They are intentionally simple and portable.
"""
from typing import List, Sequence, Dict, Any, Tuple
import math
from .utils import Document, simple_tokenize


class SparseRetriever:
    """Keyword exact-match retriever using inverted index."""

    def __init__(self, docs: Sequence[Document] = ()):  # pragma: no cover - trivial
        self.index = {}  # token -> set(doc_id)
        self.docs: Dict[str, Document] = {}
        for d in docs:
            self.add(d)

    def add(self, doc: Document):
        self.docs[doc.id] = doc
        for tok in set(simple_tokenize(doc.text)):
            self.index.setdefault(tok, set()).add(doc.id)

    def query(self, q: str, top_k: int = 5) -> List[Tuple[Document, float]]:
        q_toks = set(simple_tokenize(q))
        scores: Dict[str, float] = {}
        for tok in q_toks:
            for doc_id in self.index.get(tok, ()):  # type: ignore[arg-type]
                scores[doc_id] = scores.get(doc_id, 0.0) + 1.0
        results = sorted(scores.items(), key=lambda x: x[1], reverse=True)[:top_k]
        return [(self.docs[d_id], float(score)) for d_id, score in results]


class DenseRetriever:
    """Tiny dense retriever using bag-of-words cosine similarity.

    NOT a production embedding model — only for local experiments.
    """

    def __init__(self, docs: Sequence[Document] = ()):  # pragma: no cover - trivial
        self.docs: Dict[str, Document] = {}
        self.vectors: Dict[str, Dict[str, int]] = {}
        for d in docs:
            self.add(d)

    @staticmethod
    def _vectorize(text: str) -> Dict[str, int]:
        vec: Dict[str, int] = {}
        for tok in simple_tokenize(text):
            vec[tok] = vec.get(tok, 0) + 1
        return vec

    @staticmethod
    def _cosine(a: Dict[str, int], b: Dict[str, int]) -> float:
        num = 0.0
        for k, v in a.items():
            num += v * b.get(k, 0)
        sum_a = sum(v * v for v in a.values())
        sum_b = sum(v * v for v in b.values())
        if sum_a == 0 or sum_b == 0:
            return 0.0
        return num / math.sqrt(sum_a * sum_b)

    def add(self, doc: Document):
        self.docs[doc.id] = doc
        self.vectors[doc.id] = self._vectorize(doc.text)

    def query(self, q: str, top_k: int = 5) -> List[Tuple[Document, float]]:
        qv = self._vectorize(q)
        scores = []
        for doc_id, vec in self.vectors.items():
            scores.append((doc_id, self._cosine(qv, vec)))
        scores.sort(key=lambda x: x[1], reverse=True)
        results = [(self.docs[d_id], float(score)) for d_id, score in scores[:top_k] if score > 0.0]
        return results


class MetadataRetriever:
    """Simple filter-by-metadata retriever."""

    def __init__(self, docs: Sequence[Document] = ()):  # pragma: no cover - trivial
        self.docs: Dict[str, Document] = {d.id: d for d in docs}

    def add(self, doc: Document):
        self.docs[doc.id] = doc

    def query(self, filters: Dict[str, Any]) -> List[Tuple[Document, float]]:
        results = []
        for d in self.docs.values():
            match = True
            for k, v in filters.items():
                if d.metadata.get(k) != v:
                    match = False
                    break
            if match:
                results.append((d, 1.0))
        return results
