import os
import json
import hashlib
from datetime import datetime
from io import BytesIO

from reportlab.lib.pagesizes import letter
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, KeepTogether
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib import colors

def generate_circular_pdf_bytes(circular: dict, maps: list) -> bytes:
    buffer = BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=letter,
        rightMargin=36,
        leftMargin=36,
        topMargin=36,
        bottomMargin=36
    )
    
    styles = getSampleStyleSheet()

    # Custom styles - more formal, smaller headings, muted corporate colors
    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=14,
        leading=17,
        textColor=colors.HexColor("#0f172a"),
        spaceAfter=3
    )

    subtitle_style = ParagraphStyle(
        'DocSubtitle',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=8.5,
        leading=11,
        textColor=colors.HexColor("#475569"),
        spaceAfter=12
    )

    h1_style = ParagraphStyle(
        'H1',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=10,
        leading=13,
        textColor=colors.HexColor("#0f172a"),
        spaceBefore=8,
        spaceAfter=6,
        keepWithNext=True
    )

    label_style = ParagraphStyle(
        'Label',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=8,
        leading=10,
        textColor=colors.HexColor("#334155")
    )

    value_style = ParagraphStyle(
        'Value',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=8,
        leading=11,
        textColor=colors.HexColor("#0f172a")
    )

    req_text_style = ParagraphStyle(
        'ReqText',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=8,
        leading=11.5,
        textColor=colors.HexColor("#0f172a")
    )

    verdict_pass_style = ParagraphStyle(
        'PassVerdict',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=8,
        leading=10,
        textColor=colors.HexColor("#065f46")
    )

    verdict_fail_style = ParagraphStyle(
        'FailVerdict',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=8,
        leading=10,
        textColor=colors.HexColor("#991b1b")
    )

    verdict_pending_style = ParagraphStyle(
        'PendingVerdict',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=8,
        leading=10,
        textColor=colors.HexColor("#9a3412")
    )
    
    story = []
    
    # 1. Header Banner
    header_tag_style = ParagraphStyle(
        'TopSub',
        fontName='Helvetica-Bold',
        fontSize=7.5,
        leading=9,
        textColor=colors.HexColor("#475569"),
        spaceAfter=2
    )
    story.append(Paragraph("RAGNAROK SYSTEM SENTINEL &bull; AUDIT SERVICES", header_tag_style))
    story.append(Paragraph("REGULATORY COMPLIANCE AUDIT REPORT", title_style))
    story.append(Paragraph("Automated Compliance Verification, Swarm Consensus, and CCO Verdict Resolution", subtitle_style))
    
    # 2. Document Details (Table)
    raw_seal_source = f"{circular.get('circular_id')}-{circular.get('status')}-{len(maps)}"
    integrity_seal = hashlib.sha256(raw_seal_source.encode()).hexdigest()[:24].upper()
    
    status_raw = circular.get("status", "ACTIVE")
    status_text = status_raw.replace("_", " ").upper()
    
    details_data = [
        [
            Paragraph("Circular Reference:", label_style),
            Paragraph(circular.get("ref_num", "N/A"), value_style),
            Paragraph("Source URL:", label_style),
            Paragraph(f"<a href='{circular.get('url', '')}' color='#1e3a8a'>{circular.get('url', 'N/A')[:45]}...</a>" if circular.get('url') else "N/A", value_style)
        ],
        [
            Paragraph("Ingestion Date:", label_style),
            Paragraph(circular.get("date", "N/A"), value_style),
            Paragraph("Compliance Status:", label_style),
            Paragraph(status_text, value_style)
        ],
        [
            Paragraph("Report Generated:", label_style),
            Paragraph(datetime.now().strftime("%d/%m/%Y %H:%M:%S"), value_style),
            Paragraph("Audit Integrity Seal:", label_style),
            Paragraph(f"<b>{integrity_seal}</b>", ParagraphStyle('Seal', fontName='Courier-Bold', fontSize=8, textColor=colors.HexColor("#0f172a")))
        ]
    ]
    
    details_table = Table(details_data, colWidths=[95, 175, 100, 170])
    details_table.setStyle(TableStyle([
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
        ('BOTTOMPADDING', (0,0), (-1,-1), 3),
        ('TOPPADDING', (0,0), (-1,-1), 3),
        ('LINEBELOW', (0,2), (-1,2), 0.5, colors.HexColor("#cbd5e1")),
    ]))
    
    story.append(details_table)
    story.append(Spacer(1, 10))
    
    # 3. Title
    story.append(Paragraph("AUDITABLE COMPLIANCE OBLIGATIONS (MAPs)", h1_style))
    story.append(Spacer(1, 3))
    
    # 4. Loop MAPs
    for idx, m in enumerate(maps, 1):
        map_elements = []
        
        map_status = m.get("status", "PENDING_ROUTING")
        status_text_color = "#334155" # Default slate
        if "PASS" in map_status:
            status_text_color = "#065f46"
        elif "FAIL" in map_status or "REJECT" in map_status:
            status_text_color = "#991b1b"
        elif "PENDING" in map_status:
            status_text_color = "#9a3412"
            
        map_header_style = ParagraphStyle(
            f'MapHeader_{idx}',
            fontName='Helvetica-Bold',
            fontSize=9,
            textColor=colors.HexColor("#0f172a")
        )
        
        status_badge_text = map_status.replace("_", " ").upper()
        header_table_data = [
            [
                Paragraph(f"Action Point #{idx}: {m.get('original_department') or 'Extracted'} Department Obligation", map_header_style),
                Paragraph(f"<font color='{status_text_color}'><b>STATUS: {status_badge_text}</b></font>", ParagraphStyle('RBadge', fontName='Helvetica-Bold', fontSize=8, alignment=2))
            ]
        ]
        header_table = Table(header_table_data, colWidths=[380, 160])
        header_table.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#f1f5f9")),
            ('TOPPADDING', (0,0), (-1,-1), 5),
            ('BOTTOMPADDING', (0,0), (-1,-1), 5),
            ('LEFTPADDING', (0,0), (-1,-1), 6),
            ('RIGHTPADDING', (0,0), (-1,-1), 6),
            ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ]))
        
        assigned = m.get("assigned_departments")
        if isinstance(assigned, str):
            try:
                assigned = json.loads(assigned)
            except:
                pass
        assigned_str = ", ".join(assigned) if isinstance(assigned, list) else str(assigned or "N/A")
        
        proposals_raw = m.get("execution_proposals")
        if isinstance(proposals_raw, str):
            try:
                proposals_raw = json.loads(proposals_raw)
            except:
                pass
        
        evidence_paragraphs = []
        if isinstance(proposals_raw, list) and len(proposals_raw) > 0:
            for p in proposals_raw:
                dept_name = p.get("department", "Unknown Dept")
                action = p.get("action_taken", "No action recorded.")
                sql_q = p.get("sql_query")
                ev_str = f"<b>[{dept_name}]</b>: {action}"
                if sql_q:
                    ev_str += f"<br/><font face='Courier' size='7.5' color='#475569'>SQL Executed: {sql_q}</font>"
                evidence_paragraphs.append(Paragraph(ev_str, value_style))
        else:
            evidence_paragraphs.append(Paragraph("No evidence submitted yet.", value_style))
            
        verdict_raw = m.get("verification_result")
        if isinstance(verdict_raw, str):
            try:
                verdict_raw = json.loads(verdict_raw)
            except:
                pass
        
        reg_verdict = "PENDING"
        reg_rationale = "Verification audit pending."
        ops_verdict = "PENDING"
        ops_rationale = "Operational risk verification pending."
        cco_verdict = "PENDING"
        cco_rationale = "Jury review pending CCO sign-off."
        
        if isinstance(verdict_raw, dict):
            reg_verdict = verdict_raw.get("regulatory_verdict") or "PENDING"
            reg_rationale = verdict_raw.get("regulatory_rationale") or "No regulatory reasoning provided."
            ops_verdict = verdict_raw.get("operational_verdict") or "PENDING"
            ops_rationale = verdict_raw.get("operational_rationale") or "No operational reasoning provided."
            cco_verdict = verdict_raw.get("final_verdict") or "PENDING"
            cco_rationale = verdict_raw.get("final_rationale") or "No final reasoning provided."
            
        reg_style = verdict_pass_style if "PASS" in reg_verdict else (verdict_fail_style if "FAIL" in reg_verdict else verdict_pending_style)
        ops_style = verdict_pass_style if "PASS" in ops_verdict else (verdict_fail_style if "FAIL" in ops_verdict else verdict_pending_style)
        cco_style = verdict_pass_style if "PASS" in cco_verdict else (verdict_fail_style if "FAIL" in cco_verdict else verdict_pending_style)
        
        map_body_data = [
            [
                Paragraph("Requirement Wording:", label_style),
                Paragraph(m.get("requirement", "N/A"), req_text_style)
            ],
            [
                Paragraph("Verification Criteria:", label_style),
                Paragraph(m.get("verification_criteria", "N/A"), value_style)
            ],
            [
                Paragraph("Assigned Departments:", label_style),
                Paragraph(f"{assigned_str} (Reasoning: {m.get('routing_reasoning', 'N/A')})", value_style)
            ],
            [
                Paragraph("Submitted Evidence:", label_style),
                evidence_paragraphs[0] if len(evidence_paragraphs) == 1 else evidence_paragraphs
            ]
        ]
        
        if len(evidence_paragraphs) > 1:
            evidence_cell = []
            for ep in evidence_paragraphs:
                evidence_cell.append(ep)
                evidence_cell.append(Spacer(1, 3))
            map_body_data[3][1] = evidence_cell
            
        map_body_data.extend([
            [
                Paragraph("Regulatory Auditor:", label_style),
                Table([
                    [Paragraph(reg_verdict, reg_style), Paragraph(reg_rationale, value_style)]
                ], colWidths=[75, 365], style=[('VALIGN', (0,0), (-1,-1), 'TOP'), ('LEFTPADDING', (0,0), (-1,-1), 0), ('RIGHTPADDING', (0,0), (-1,-1), 0), ('TOPPADDING', (0,0), (-1,-1), 0), ('BOTTOMPADDING', (0,0), (-1,-1), 0)])
            ],
            [
                Paragraph("Operational Auditor:", label_style),
                Table([
                    [Paragraph(ops_verdict, ops_style), Paragraph(ops_rationale, value_style)]
                ], colWidths=[75, 365], style=[('VALIGN', (0,0), (-1,-1), 'TOP'), ('LEFTPADDING', (0,0), (-1,-1), 0), ('RIGHTPADDING', (0,0), (-1,-1), 0), ('TOPPADDING', (0,0), (-1,-1), 0), ('BOTTOMPADDING', (0,0), (-1,-1), 0)])
            ],
            [
                Paragraph("Chief Compliance Officer:", label_style),
                Table([
                    [Paragraph(cco_verdict, cco_style), Paragraph(cco_rationale, value_style)]
                ], colWidths=[75, 365], style=[('VALIGN', (0,0), (-1,-1), 'TOP'), ('LEFTPADDING', (0,0), (-1,-1), 0), ('RIGHTPADDING', (0,0), (-1,-1), 0), ('TOPPADDING', (0,0), (-1,-1), 0), ('BOTTOMPADDING', (0,0), (-1,-1), 0)])
            ]
        ])
        
        body_table = Table(map_body_data, colWidths=[115, 425])
        body_table.setStyle(TableStyle([
            ('VALIGN', (0,0), (-1,-1), 'TOP'),
            ('BOTTOMPADDING', (0,0), (-1,-1), 5),
            ('TOPPADDING', (0,0), (-1,-1), 5),
            ('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#ffffff")),
            ('LINEBELOW', (0,0), (-1,-2), 0.5, colors.HexColor("#f1f5f9")),
        ]))
        
        map_container_data = [
            [header_table],
            [body_table]
        ]
        map_container = Table(map_container_data, colWidths=[540])
        map_container.setStyle(TableStyle([
            ('LINELEFT', (0,0), (-1,-1), 0.5, colors.HexColor("#cbd5e1")),
            ('LINERIGHT', (0,0), (-1,-1), 0.5, colors.HexColor("#cbd5e1")),
            ('LINEABOVE', (0,0), (-1,0), 0.5, colors.HexColor("#cbd5e1")),
            ('LINEBELOW', (0,-1), (-1,-1), 0.5, colors.HexColor("#cbd5e1")),
            ('BOTTOMPADDING', (0,0), (-1,-1), 0),
            ('TOPPADDING', (0,0), (-1,-1), 0),
            ('LEFTPADDING', (0,0), (-1,-1), 0),
            ('RIGHTPADDING', (0,0), (-1,-1), 0),
        ]))
        
        map_elements.append(map_container)
        map_elements.append(Spacer(1, 10))
        
        story.append(KeepTogether(map_elements))
        
    # 5. Sign-off Section
    sign_off_elements = []
    sign_off_elements.append(Spacer(1, 15))
    
    sign_data = [
        [
            Paragraph("Prepared By: <b>RAGnarok Compliance Agent Swarm</b>", value_style),
            Paragraph("Reviewed and Authorized By:", value_style)
        ],
        [
            Paragraph("Signature: _______________________", value_style),
            Paragraph("Signature: _______________________", value_style)
        ],
        [
            Paragraph("Date: ___________________________", value_style),
            Paragraph("Title: <b>Chief Compliance Officer</b>", value_style)
        ]
    ]
    sign_table = Table(sign_data, colWidths=[270, 270])
    sign_table.setStyle(TableStyle([
        ('BOTTOMPADDING', (0,0), (-1,-1), 8),
        ('TOPPADDING', (0,0), (-1,-1), 8),
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
    ]))
    sign_off_elements.append(sign_table)
    story.append(KeepTogether(sign_off_elements))
    
    doc.build(story)
    
    pdf_bytes = buffer.getvalue()
    buffer.close()
    return pdf_bytes
