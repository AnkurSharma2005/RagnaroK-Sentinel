"""Continuous background worker daemon for compliance pipeline orchestration."""
import time
import threading
import logging
import sqlite3
from app.services.pipeline_service import PipelineService
from app.core.config import PIPELINE_DB_PATH
from app.models.enums import PENDING_ROUTING, PENDING_PROPOSAL, PENDING_VERIFICATION

logger = logging.getLogger("pipeline_worker")

# Thread safety lock/flag to ensure only one worker loop cycle runs at a time
_worker_running = False

def start_pipeline_worker():
    """Starts the continuous background worker on a daemon thread."""
    global _worker_running
    
    def worker_loop():
        global _worker_running
        
        # Wait for the main FastAPI server application to initialize and bind
        time.sleep(5)
        logger.info("Pipeline background worker daemon started.")
        
        pipeline = PipelineService()
        
        while True:
            try:
                if not PIPELINE_DB_PATH.exists():
                    time.sleep(10)
                    continue
                
                # Double-check database connection and query pending tasks
                conn = sqlite3.connect(PIPELINE_DB_PATH, timeout=30)
                cursor = conn.cursor()
                
                # Check counts of tasks in each state
                cursor.execute("SELECT COUNT(*) FROM maps WHERE status = ?", (PENDING_ROUTING,))
                routing_count = cursor.fetchone()[0]
                
                cursor.execute("SELECT COUNT(*) FROM maps WHERE status = ?", (PENDING_PROPOSAL,))
                proposal_count = cursor.fetchone()[0]
                
                cursor.execute("SELECT COUNT(*) FROM maps WHERE status = ?", (PENDING_VERIFICATION,))
                verification_count = cursor.fetchone()[0]
                
                conn.close()
                
                # Execute pipeline steps if any pending tasks exist and worker isn't already processing
                if not _worker_running and (routing_count > 0 or proposal_count > 0 or verification_count > 0):
                    _worker_running = True
                    try:
                        # 1. Step 4: Routing
                        if routing_count > 0:
                            logger.info(f"Worker: Found {routing_count} MAPs pending routing. Running Step 4...")
                            pipeline.route_maps()
                        
                        # 2. Step 5: Proposal Generation
                        if proposal_count > 0:
                            logger.info(f"Worker: Found {proposal_count} MAPs pending proposal. Running Step 5...")
                            pipeline.propose_executions()
                            
                        # 3. Step 6: Verification
                        if verification_count > 0:
                            logger.info(f"Worker: Found {verification_count} MAPs pending verification. Running Step 6...")
                            pipeline.verify_maps()
                            
                    finally:
                        _worker_running = False
                        
            except Exception as e:
                _worker_running = False
                logger.error(f"Error in pipeline background worker cycle: {e}", exc_info=True)
                
            time.sleep(5)

    thread = threading.Thread(target=worker_loop, daemon=True, name="PipelineWorkerDaemon")
    thread.start()
