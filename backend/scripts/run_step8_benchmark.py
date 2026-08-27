import os
import psycopg2
from psycopg2.extras import DictCursor
import os
from dotenv import load_dotenv
load_dotenv()
import random
from dotenv import load_dotenv
from langsmith import Client
from langsmith.evaluation import evaluate, LangChainStringEvaluator

# Load environment variables (including LANGCHAIN_API_KEY)
load_dotenv()

# Check if LangSmith is configured
if not os.getenv("LANGCHAIN_API_KEY"):
    print("❌ ERROR: LANGCHAIN_API_KEY is missing from .env. Please add it to run benchmarks.")
    exit(1)

# Ensure tracing is enabled for this script
os.environ["LANGCHAIN_TRACING_V2"] = "true"
os.environ["LANGCHAIN_PROJECT"] = "RagnaroK-Sentinel-Pipeline"

# Import our pipeline functions
from app.services.map_generator import generate_maps_from_circular

def setup_dataset_and_run():
    print("🚀 Initializing LangSmith Benchmarking Pipeline...")
    
    # 1. Fetch 1 random circular from the database
    db_path = os.path.join(os.path.dirname(os.path.dirname(__file__)), "data", "pipeline_state.db")
    if not os.path.exists(db_path):
        print(f"❌ ERROR: Database not found at {db_path}. Run setup_pipeline_db.py first.")
        return

    conn = psycopg2.connect(os.environ.get("DATABASE_URL"))
    cursor = conn.cursor(cursor_factory=DictCursor)
    
    cursor.execute("SELECT * FROM circulars ORDER BY RANDOM() LIMIT 1")
    circular = cursor.fetchone()
    conn.close()
    
    if not circular:
        print("❌ ERROR: No circulars found in the database.")
        return
        
    print(f"📄 Selected Random Circular: {circular['ref_num']}")
    
    # Initialize LangSmith Client
    client = Client()
    dataset_name = "RagnaroK_Benchmark_Dataset"
    
    # 2. Check if dataset exists, if not create it
    try:
        dataset = client.read_dataset(dataset_name=dataset_name)
        print(f"✅ Found existing LangSmith dataset: {dataset_name}")
    except Exception:
        print(f"🛠️ Creating new LangSmith dataset: {dataset_name}...")
        dataset = client.create_dataset(
            dataset_name=dataset_name,
            description="Hold-out circulars for testing the MAP extraction pipeline."
        )
        
        # Add the random circular as a data point
        client.create_example(
            inputs={"circular_text": circular['content_snippet']},
            outputs={"expected_map_count": 5}, # Dummy ground truth for evaluation
            dataset_id=dataset.id,
        )

    # 3. Define the pipeline wrapper to evaluate
    def extraction_pipeline(inputs: dict) -> dict:
        """The target function that LangSmith will evaluate."""
        maps = generate_maps_from_circular(
            circular_text=inputs["circular_text"],
            context="Evaluate this standalone circular."
        )
        
        # Convert MAP objects back to strings/dicts for the evaluator
        extracted_text = "\\n".join([f"- {m.requirement}" for m in maps])
        return {"extracted_maps": extracted_text, "map_count": len(maps)}

    # 4. Define custom LLM-as-a-Judge evaluators
    # We use LangChain's built-in string evaluators for Criteria
    accuracy_evaluator = LangChainStringEvaluator(
        "criteria",
        config={
            "criteria": {
                "accuracy": "Does the extracted text accurately reflect the actionable compliance requirements of the input circular without hallucinating%s"
            }
        }
    )
    
    conciseness_evaluator = LangChainStringEvaluator(
        "criteria",
        config={
            "criteria": {
                "conciseness": "Are the extracted action points concise, avoiding unnecessary boilerplate text%s"
            }
        }
    )

    # 5. Run the Benchmark!
    print(f"🚦 Running evaluation on dataset '{dataset_name}'...")
    
    experiment_results = evaluate(
        extraction_pipeline,
        data=dataset_name,
        evaluators=[accuracy_evaluator, conciseness_evaluator],
        experiment_prefix="Gemini-Flash-Extractor-Test",
        metadata={"model": "gemini-1.5-flash", "pipeline_step": "Extraction"}
    )
    
    print("\n✅ Benchmarking Complete!")
    print("📊 View your rich visualization dashboards at: https://smith.langchain.com/")

if __name__ == "__main__":
    setup_dataset_and_run()
