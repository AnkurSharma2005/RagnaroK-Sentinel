"""Vision-based evidence verification for uploaded images."""
from __future__ import annotations

import json
import re

from app.services.llm_service import get_vision_llm


def parse_json_from_response(content: str) -> dict:
    cleaned = content.strip()
    if cleaned.startswith("```"):
        cleaned = re.sub(r"^```(?:json)?\n?", "", cleaned)
        cleaned = re.sub(r"\n?```$", "", cleaned)
        cleaned = cleaned.strip()

    try:
        return json.loads(cleaned)
    except Exception:
        match = re.search(r"\{.*\}", cleaned, re.DOTALL)
        if match:
            try:
                return json.loads(match.group(0))
            except Exception:
                pass

    if "VERIFIED_PASS" in content:
        return {"final_verdict": "VERIFIED_PASS", "final_rationale": content}
    return {"final_verdict": "VERIFIED_FAIL", "final_rationale": content}


def verify_image_evidence(
    image_base64: str,
    file_ext: str,
    requirement: str,
    criteria: str,
    action_taken: str = "",
    sql_query: str = ""
) -> dict:
    from langchain_core.messages import HumanMessage

    mime_type = f"image/{file_ext.strip('.')}"
    if mime_type == "image/jpg":
        mime_type = "image/jpeg"

    prompt = f"""
You are the Chief Compliance Officer AI. Verify if the uploaded image provides sufficient evidence to satisfy the following regulatory requirement:

Requirement: {requirement}
Verification Criteria: {criteria}
User Action Taken Note: {action_taken}
Proposed SQL Query: {sql_query}

Please analyze the image content along with the User Action Taken Note and Proposed SQL Query carefully. Does it show that the required action has been taken and satisfies the criteria?
Output your response as a raw JSON object with exactly these two keys:
1. "final_verdict": Must be "VERIFIED_PASS" or "VERIFIED_FAIL"
2. "final_rationale": A detailed analysis of the evidence shown in the image and why it passes or fails.
Do not output any other text or markdown formatting outside the JSON block.
"""

    message = HumanMessage(
        content=[
            {"type": "text", "text": prompt},
            {
                "type": "image_url",
                "image_url": {"url": f"data:{mime_type};base64,{image_base64}"},
            },
        ]
    )

    try:
        response = get_vision_llm().invoke([message])
        return parse_json_from_response(response.content)
    except Exception as exc:
        return {
            "final_verdict": "VERIFIED_FAIL",
            "final_rationale": (
                "Autonomous verification failed because the Vision LLM was unavailable. "
                f"Error: {exc}"
            ),
        }
