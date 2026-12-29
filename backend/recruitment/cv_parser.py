"""
CV Parser — extracts structured fields from PDF and DOCX files.

Extracted fields:
  full_name, email, phone, employment_history[]

Strategy:
  1. Extract raw text from the file.
  2. Use regex to pull email and phone.
  3. Use the first non-empty line as the candidate's name (heuristic —
     CV files almost always start with the applicant's name).
  4. Detect employment history by scanning for date patterns near job titles.
"""
import re
import io
import logging
from typing import IO

logger = logging.getLogger(__name__)

# ── Regex patterns ─────────────────────────────────────────────────────────────
_EMAIL_RE = re.compile(r'[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}')
_PHONE_RE = re.compile(r'(?:\+?251|0)?[\s\-]?[79]\d{8}|(?:\+?[0-9]{1,3}[\s\-]?)?[\(]?[0-9]{3}[\)]?[\s\-]?[0-9]{3,4}[\s\-]?[0-9]{3,4}')
# Matches "Jan 2020 – Dec 2022", "2019 - 2021", "2022/03 — present", etc.
_DATE_RANGE_RE = re.compile(
    r'(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)?\.?\s*\d{4}'
    r'\s*(?:–|-|—|to)\s*'
    r'(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)?\.?\s*(?:\d{4}|[Pp]resent|[Cc]urrent|[Nn]ow)',
    re.IGNORECASE,
)


def _extract_text_pdf(file_bytes: bytes) -> str:
    """Extract plain text from a PDF using pdfminer.six."""
    try:
        from pdfminer.high_level import extract_text_to_fp
        from pdfminer.layout import LAParams
        output = io.StringIO()
        extract_text_to_fp(
            io.BytesIO(file_bytes), output,
            laparams=LAParams(), output_type='text', codec='utf-8',
        )
        return output.getvalue()
    except Exception as exc:
        logger.warning('PDF extraction failed: %s', exc)
        return ''


def _extract_text_docx(file_bytes: bytes) -> str:
    """Extract plain text from a DOCX using python-docx."""
    try:
        import docx
        doc = docx.Document(io.BytesIO(file_bytes))
        return '\n'.join(p.text for p in doc.paragraphs if p.text.strip())
    except Exception as exc:
        logger.warning('DOCX extraction failed: %s', exc)
        return ''


def _guess_name(lines: list[str]) -> str:
    """Return the first non-empty line that looks like a person's name."""
    for line in lines[:10]:
        line = line.strip()
        # Skip lines that are clearly not names
        if not line:
            continue
        if '@' in line or re.search(r'\d{4}', line):
            continue
        if len(line.split()) < 2 or len(line) > 60:
            continue
        # Looks like a name: 2-5 words, no numbers
        if re.match(r'^[A-Za-z\s\.\-\']+$', line):
            return line
    return ''


def _extract_employment(text: str) -> list[dict]:
    """
    Extract employment history entries.
    Returns a list of dicts: {employer, title, start, end}
    """
    history = []
    lines = text.splitlines()

    for i, line in enumerate(lines):
        match = _DATE_RANGE_RE.search(line)
        if not match:
            continue

        # Parse the date range
        date_str = match.group(0)
        parts = re.split(r'\s*(?:–|-|—|to)\s*', date_str, flags=re.IGNORECASE)
        start = parts[0].strip() if len(parts) > 0 else ''
        end   = parts[1].strip() if len(parts) > 1 else ''

        # Look at surrounding lines for employer / title
        context_lines = lines[max(0, i-2): i+3]
        context = ' | '.join(l.strip() for l in context_lines if l.strip())

        history.append({
            'employer': context[:120],
            'title':    '',
            'start':    start,
            'end':      end,
        })

        # Avoid duplicates for multi-line date entries
        if len(history) >= 10:
            break

    return history


def parse_cv(file_obj: IO[bytes], filename: str) -> dict:
    """
    Parse a CV file and return extracted fields.

    Args:
        file_obj: A file-like object (Django InMemoryUploadedFile or similar)
        filename: Original filename — used to determine type (pdf / docx)

    Returns:
        dict with keys: full_name, email, phone, employment_history, raw_text_length
    """
    file_bytes = file_obj.read()
    ext = filename.rsplit('.', 1)[-1].lower()

    if ext == 'pdf':
        text = _extract_text_pdf(file_bytes)
    elif ext in ('docx', 'doc'):
        text = _extract_text_docx(file_bytes)
    else:
        text = ''

    lines = [l for l in text.splitlines() if l.strip()]

    email_match = _EMAIL_RE.search(text)
    phone_match = _PHONE_RE.search(text)

    return {
        'full_name':          _guess_name(lines),
        'email':              email_match.group(0) if email_match else '',
        'phone':              phone_match.group(0).strip() if phone_match else '',
        'employment_history': _extract_employment(text),
        'raw_text_length':    len(text),
    }
