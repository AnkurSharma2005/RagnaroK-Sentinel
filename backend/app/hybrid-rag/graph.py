"""Graph-based retrieval for PDF chunks stored in Neo4j."""
from __future__ import annotations

import os
from collections import deque
from hashlib import blake2b
from typing import Any, Dict, List, Optional, Set, Tuple
from uuid import uuid4

from dotenv import load_dotenv
load_dotenv()


from neo4j import GraphDatabase

from .utila import (
    chunk_text,
    current_utc_iso,
    extract_pdf_text,
    simple_tokenize,
    metadata_filter_query
)


class GraphNeo4jRAG:
    def __init__(
        self,
        neo4j_uri: Optional[str] = None,
        neo4j_user: Optional[str] = None,
        neo4j_password: Optional[str] = None,
    ) -> None:
        uri = neo4j_uri or os.getenv("NEO4J_URI", "bolt://localhost:7687")
        user = neo4j_user or os.getenv("NEO4J_USERNAME", "neo4j")
        password = neo4j_password or os.getenv("NEO4J_PASSWORD", "password")
        self.driver = GraphDatabase.driver(uri, auth=(user, password))

    def close(self):
        self.driver.close()

    def ensure_indexes(self) -> None:
        with self.driver.session() as session:
            session.run("CREATE CONSTRAINT IF NOT EXISTS FOR (n:Chunk) REQUIRE n.id IS UNIQUE")
            session.run("CREATE CONSTRAINT IF NOT EXISTS FOR (d:Document) REQUIRE d.doc_id IS UNIQUE")
            session.run("CREATE INDEX IF NOT EXISTS FOR (n:Chunk) ON (n.page_number)")

    def ingest_pdf(
        self,
        pdf_path: str,
        *,
        doc_id: Optional[str] = None,
        metadata: Optional[Dict[str, Any]] = None,
        chunk_size: int = 900,
        overlap: int = 150,
    ) -> List[str]:
        doc_id = doc_id or f"pdf-{uuid4().hex}"
        metadata = dict(metadata or {})
        node_ids: List[str] = []

        with self.driver.session() as session:
            # Delete existing chunks for this doc
            session.run('''
                MATCH (d:Document {doc_id: $doc_id})-[:HAS_CHUNK]->(c:Chunk)
                DETACH DELETE c
            ''', {"doc_id": doc_id})
            session.run('MATCH (d:Document {doc_id: $doc_id}) DELETE d', {"doc_id": doc_id})

            # Create document node
            session.run('''
                CREATE (d:Document {
                    doc_id: $doc_id,
                    source_file: $pdf_path,
                    created_at: $created_at
                })
            ''', {"doc_id": doc_id, "pdf_path": pdf_path, "created_at": current_utc_iso()})

            chunk_index = 0
            for page in extract_pdf_text(pdf_path):
                page_number = int(page["page"])
                page_chunks = chunk_text(page["text"], chunk_size=chunk_size, overlap=overlap)
                previous_node_id: Optional[str] = None
                for chunk in page_chunks:
                    node_id = self._node_id(doc_id, page_number, chunk_index, chunk)
                    
                    tokens = simple_tokenize(chunk)
                    # Create chunk node
                    session.run('''
                        MATCH (d:Document {doc_id: $doc_id})
                        MERGE (c:Chunk {id: $node_id})
                        ON CREATE SET 
                            c.doc_id = $doc_id,
                            c.page_number = $page_number,
                            c.chunk_index = $chunk_index,
                            c.text = $text,
                            c.tokens = $tokens,
                            c.created_at = $created_at
                        MERGE (d)-[:HAS_CHUNK]->(c)
                    ''', {
                        "doc_id": doc_id,
                        "node_id": node_id,
                        "page_number": page_number,
                        "chunk_index": chunk_index,
                        "text": chunk,
                        "tokens": tokens,
                        "created_at": current_utc_iso()
                    })
                    node_ids.append(node_id)

                    if previous_node_id is not None:
                        session.run('''
                            MATCH (prev:Chunk {id: $prev_id})
                            MATCH (curr:Chunk {id: $curr_id})
                            MERGE (prev)-[:NEXT_CHUNK {weight: 1.0, relation: "sequential"}]->(curr)
                        ''', {"prev_id": previous_node_id, "curr_id": node_id})
                    
                    previous_node_id = node_id
                    chunk_index += 1

        return node_ids

    def ingest_text(
        self,
        text: str,
        *,
        source_file: str = "inline-text",
        doc_id: Optional[str] = None,
        metadata: Optional[Dict[str, Any]] = None,
        chunk_size: int = 900,
        overlap: int = 150,
        page_number: int = 1,
    ) -> List[str]:
        doc_id = doc_id or f"text-{uuid4().hex}"
        metadata = dict(metadata or {})
        node_ids: List[str] = []

        with self.driver.session() as session:
            # Delete existing chunks
            session.run('''
                MATCH (d:Document {doc_id: $doc_id})-[:HAS_CHUNK]->(c:Chunk)
                DETACH DELETE c
            ''', {"doc_id": doc_id})
            session.run('MATCH (d:Document {doc_id: $doc_id}) DELETE d', {"doc_id": doc_id})

            # Create document node
            session.run('''
                CREATE (d:Document {
                    doc_id: $doc_id,
                    source_file: $source_file,
                    created_at: $created_at
                })
            ''', {"doc_id": doc_id, "source_file": source_file, "created_at": current_utc_iso()})

            previous_node_id: Optional[str] = None

            for chunk_index, chunk in enumerate(chunk_text(text, chunk_size=chunk_size, overlap=overlap)):
                node_id = self._node_id(doc_id, page_number, chunk_index, chunk)
                tokens = simple_tokenize(chunk)
                
                session.run('''
                    MATCH (d:Document {doc_id: $doc_id})
                    MERGE (c:Chunk {id: $node_id})
                    ON CREATE SET 
                        c.doc_id = $doc_id,
                        c.page_number = $page_number,
                        c.chunk_index = $chunk_index,
                        c.text = $text,
                        c.tokens = $tokens,
                        c.created_at = $created_at
                    MERGE (d)-[:HAS_CHUNK]->(c)
                ''', {
                    "doc_id": doc_id,
                    "node_id": node_id,
                    "page_number": page_number,
                    "chunk_index": chunk_index,
                    "text": chunk,
                    "tokens": tokens,
                    "created_at": current_utc_iso()
                })
                node_ids.append(node_id)

                if previous_node_id is not None:
                    session.run('''
                        MATCH (prev:Chunk {id: $prev_id})
                        MATCH (curr:Chunk {id: $curr_id})
                        MERGE (prev)-[:NEXT_CHUNK {weight: 1.0, relation: "sequential"}]->(curr)
                    ''', {"prev_id": previous_node_id, "curr_id": node_id})
                
                previous_node_id = node_id

        return node_ids

    def search(
        self,
        query: str,
        *,
        top_k: int = 5,
        filters: Optional[Dict[str, Any]] = None,
        hops: int = 1,
    ) -> List[Dict[str, Any]]:
        seeds = self._seed_nodes(query, top_k=top_k, filters=filters)
        if not seeds:
            return []

        # Graph traversal for related nodes
        results_map = {seed["id"]: seed for seed in seeds}
        scores = {seed["id"]: seed["score"] for seed in seeds}

        with self.driver.session() as session:
            for seed in seeds:
                res = session.run(f'''
                    MATCH (start:Chunk {{id: $seed_id}})-[r:NEXT_CHUNK*1..{hops}]-(neighbor:Chunk)
                    RETURN neighbor, r
                ''', {"seed_id": seed["id"]})
                
                for record in res:
                    neighbor = record["neighbor"]
                    nid = neighbor["id"]
                    
                    # Compute a simple score attenuation based on hops
                    # Using a simplified 0.5 attenuation per hop
                    if nid not in scores:
                        scores[nid] = 0.0
                        results_map[nid] = dict(neighbor)
                        
                    scores[nid] += 0.5

        final_results = []
        for nid, score in sorted(scores.items(), key=lambda item: item[1], reverse=True)[:top_k]:
            node_dict = results_map[nid]
            node_dict["score"] = score
            final_results.append(node_dict)
            
        return final_results

    def answer(
        self,
        query: str,
        *,
        top_k: int = 5,
        filters: Optional[Dict[str, Any]] = None,
        hops: int = 1,
    ) -> Dict[str, Any]:
        results = self.search(query, top_k=top_k, filters=filters, hops=hops)
        context = [f"[p.{item.get('page_number')}] {item.get('text', '')}" for item in results]
        return {
            "query": query,
            "retriever": "graph",
            "results": results,
            "context": "\n\n".join(context),
        }

    def _seed_nodes(
        self,
        query: str,
        *,
        top_k: int,
        filters: Optional[Dict[str, Any]] = None,
    ) -> List[Dict[str, Any]]:
        query_tokens = set(simple_tokenize(query))
        scored: List[Dict[str, Any]] = []
        
        with self.driver.session() as session:
            # We fetch all chunks and score them in python, similar to mongo implementation
            # In a production system, we'd use Neo4j Full Text Search or Vector Search
            res = session.run("MATCH (c:Chunk) RETURN c")
            for record in res:
                node = dict(record["c"])
                tokens = set(node.get("tokens", simple_tokenize(node.get("text", ""))))
                score = float(len(query_tokens & tokens))
                if score <= 0:
                    continue
                node["score"] = score
                scored.append(node)
                
        scored.sort(key=lambda row: row["score"], reverse=True)
        return scored[:top_k]

    @staticmethod
    def _node_id(doc_id: str, page_number: int, chunk_index: int, chunk: str) -> str:
        digest = blake2b(chunk.encode("utf-8"), digest_size=12).hexdigest()
        return f"graph:{doc_id}:{page_number}:{chunk_index}:{digest}"
