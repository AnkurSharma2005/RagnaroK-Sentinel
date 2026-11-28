"""Unified CLI for setup, RAG indexing, and pipeline steps."""
from __future__ import annotations

import argparse
import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent


def _run(description: str, func) -> int:
    print(f"\n==> {description}")
    try:
        func()
        return 0
    except SystemExit as exc:
        return exc.code if isinstance(exc.code, int) else 1
    except Exception as exc:
        print(f"ERROR: {exc}")
        return 1


def main(argv: list[str] | None = None) -> int:
    if str(BACKEND_DIR) not in sys.path:
        sys.path.insert(0, str(BACKEND_DIR))

    from app.services.pipeline_service import PipelineService
    from app.services.rag_service import build_rag_index

    pipeline = PipelineService()

    parser = argparse.ArgumentParser(description="RagnaroK Sentinel CLI")
    sub = parser.add_subparsers(dest="command", required=True)

    setup = sub.add_parser("setup", help="Initialize local environment")
    setup_sub = setup.add_subparsers(dest="setup_command", required=True)
    setup_sub.add_parser("db", help="Create pipeline database tables")
    setup_sub.add_parser("users", help="Seed default users")

    sub.add_parser("rag", help="Build MongoDB RAG index from historical circulars")
    sub.add_parser("demo", help="Reset DB and run demo pipeline")

    pipeline_parser = sub.add_parser("pipeline", help="Run compliance pipeline steps")
    pipeline_sub = pipeline_parser.add_subparsers(dest="pipeline_command", required=True)
    pipeline_sub.add_parser("extract", help="Step 3: generate MAPs")
    pipeline_sub.add_parser("route", help="Step 4: route MAPs")
    pipeline_sub.add_parser("propose", help="Step 5: generate proposals")
    pipeline_sub.add_parser("approve", help="Step 5b: auto-approve proposals")
    pipeline_sub.add_parser("verify", help="Step 6: verify pending MAPs")

    args = parser.parse_args(argv)

    if args.command == "setup":
        if args.setup_command == "db":
            return _run("Initialize pipeline database", pipeline.setup_db)
        if args.setup_command == "users":
            return _run("Seed default users", pipeline.seed_users)

    if args.command == "rag":
        def _build() -> None:
            count = build_rag_index(held_out_count=10)
            if count == 0:
                raise SystemExit("No documents found to index.")
            print(f"Indexed {count} historical circular(s) into MongoDB.")

        return _run("Build MongoDB RAG index", _build)

    if args.command == "pipeline":
        handlers = {
            "extract": pipeline.extract_maps,
            "route": pipeline.route_maps,
            "propose": pipeline.propose_executions,
            "approve": lambda: pipeline.approve_proposals(auto=True),
            "verify": pipeline.verify_maps,
        }
        handler = handlers.get(args.pipeline_command)
        if handler:
            return _run(f"Pipeline: {args.pipeline_command}", handler)

    if args.command == "demo":
        from app.core.config import PIPELINE_DB_PATH

        if PIPELINE_DB_PATH.exists():
            PIPELINE_DB_PATH.unlink()

        steps = [
            ("Initialize pipeline database", pipeline.setup_db),
            ("Seed default users", pipeline.seed_users),
            ("Build RAG index", lambda: build_rag_index(held_out_count=10)),
            ("Extract MAPs", pipeline.extract_maps),
            ("Route MAPs", pipeline.route_maps),
            ("Generate proposals", pipeline.propose_executions),
        ]
        for description, func in steps:
            code = _run(description, func)
            if code != 0 and description == "Build RAG index":
                print("Warning: RAG build skipped (check MongoDB / rbi_cache.db).")
                continue
            if code != 0:
                return code
        return 0

    parser.print_help()
    return 1


if __name__ == "__main__":
    raise SystemExit(main())
