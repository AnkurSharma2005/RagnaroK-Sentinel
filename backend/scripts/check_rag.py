"""Ingest PDFs from `backend/downloads` into Hybrid RAG and run a query.

This script loads the hybrid RAG modules from `backend/app/hybrid-rag`, ingests
every PDF in `backend/downloads`, and prints the top query results.
"""
from __future__ import annotations

import argparse
import json
import os
import sys
from pathlib import Path
from typing import Iterable, List

from dotenv import load_dotenv


def _load_hybrid_rag():
	script_dir = Path(__file__).resolve().parent
	backend_root = script_dir.parent
	hybrid_rag_dir = backend_root / "app" / "hybrid-rag"

	if str(hybrid_rag_dir) not in sys.path:
		sys.path.insert(0, str(hybrid_rag_dir))

	from rag import HybridRAG  # type: ignore

	return HybridRAG


def _pdf_files(downloads_dir: Path) -> List[Path]:
	return sorted(path for path in downloads_dir.iterdir() if path.is_file() and path.suffix.lower() == ".pdf")


def _print_results(results: Iterable[dict]) -> None:
	for item in results:
		print(json.dumps(item, indent=2, default=str))


def main() -> int:
	# Load environment variables from .env
	script_dir = Path(__file__).resolve().parent
	backend_root = script_dir.parent
	load_dotenv(backend_root / ".env")

	parser = argparse.ArgumentParser(description="Ingest PDFs from backend/downloads and query Hybrid RAG.")
	parser.add_argument("--downloads-dir", default=str(Path(__file__).resolve().parent.parent / "downloads"), help="Directory containing PDFs to ingest.")
	parser.add_argument("--query", default="What are the key points in the uploaded documents?", help="Query to run after ingestion.")
	parser.add_argument("--top-k", type=int, default=5, help="Number of results to return.")
	parser.add_argument("--mongo-uri", default=os.getenv("MONGODB_URI") or os.getenv("MONGO_URI"), help="MongoDB connection string. Defaults to MONGODB_URI or mongodb://localhost:27017.")
	parser.add_argument("--database-name", default="hybrid_rag", help="MongoDB database name.")
	parser.add_argument("--chunk-size", type=int, default=900, help="Chunk size used when ingesting PDFs.")
	parser.add_argument("--overlap", type=int, default=150, help="Chunk overlap used when ingesting PDFs.")
	args = parser.parse_args()

	downloads_dir = Path(args.downloads_dir).resolve()
	if not downloads_dir.exists():
		print(f"Downloads directory not found: {downloads_dir}")
		return 1

	pdfs = _pdf_files(downloads_dir)
	if not pdfs:
		print(f"No PDF files found in {downloads_dir}")
		return 0

	HybridRAG = _load_hybrid_rag()
	rag = HybridRAG(mongo_uri=args.mongo_uri, database_name=args.database_name)
	rag.ensure_indexes()

	print(f"Found {len(pdfs)} PDF(s) in {downloads_dir}")
	for pdf_path in pdfs:
		print(f"Ingesting: {pdf_path.name}")
		try:
			ingest_result = rag.ingest_pdf(
				str(pdf_path),
				doc_id=pdf_path.stem,
				metadata={"source_file": pdf_path.name, "file_stem": pdf_path.stem},
				chunk_size=args.chunk_size,
				overlap=args.overlap,
			)
		except Exception as exc:
			print(f"  skipped: {exc}")
			continue

		counts = {name: len(ids) for name, ids in ingest_result.items()}
		print(f"  chunks stored: {counts}")

	print()
	print(f"Query: {args.query}")
	response = rag.answer(args.query, top_k=args.top_k)
	print("Top results:")
	_print_results(response.get("results", []))
	if response.get("context"):
		print()
		print("Context:")
		print(response["context"])

	return 0


if __name__ == "__main__":
	raise SystemExit(main())
