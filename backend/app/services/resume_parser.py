import re
import fitz  # PyMuPDF
from typing import Dict, Any, List, Set
from app.schemas.resume import ParsedResumeData

# Comprehensive Skill Dictionaries for Rule-Based Extraction
TECHNICAL_SKILLS_CATALOG = {
    # Languages
    "python", "javascript", "typescript", "java", "c++", "c#", "c", "go", "golang", "rust",
    "ruby", "php", "swift", "kotlin", "r", "matlab", "scala", "dart",
    # Frontend
    "react", "react.js", "next.js", "vue", "vue.js", "angular", "html", "html5", "css", "css3",
    "tailwind css", "tailwind", "bootstrap", "sass", "redux", "vite", "webpack",
    # Backend & Frameworks
    "fastapi", "django", "flask", "node.js", "express", "express.js", "spring boot", "spring",
    "asp.net", ".net", "graphql", "rest api", "restful api", "grpc", "microservices",
    # Databases & Caching
    "postgresql", "postgres", "mysql", "mongodb", "sqlite", "redis", "elasticsearch", "oracle",
    "dynamodb", "cassandra", "firebase", "mariadb", "sql",
    # Cloud, DevOps & Tools
    "docker", "kubernetes", "aws", "amazon web services", "azure", "google cloud", "gcp",
    "git", "github", "gitlab", "linux", "bash", "ci/cd", "terraform", "ansible", "nginx",
    # Data Science & AI
    "pandas", "numpy", "scikit-learn", "tensorflow", "pytorch", "machine learning", "deep learning",
    "nlp", "computer vision", "power bi", "tableau", "excel", "data analysis", "data structures",
    "algorithms", "oop", "system design"
}

SOFT_SKILLS_CATALOG = {
    "communication", "teamwork", "leadership", "problem solving", "critical thinking",
    "adaptability", "time management", "collaboration", "work ethic", "attention to detail",
    "project management", "decision making", "interpersonal skills", "presentation skills",
    "conflict resolution", "creativity"
}

EDUCATION_KEYWORDS = [
    "b.tech", "btech", "b.e.", "be", "bachelor of technology", "bachelor of engineering",
    "m.tech", "mtech", "b.sc", "m.sc", "bca", "mca", "computer science",
    "information technology", "electronics", "high school", "cbse", "icse"
]

def extract_text_from_pdf(file_path: str) -> str:
    """Extracts raw text layer from a PDF document using PyMuPDF."""
    text_content = []
    with fitz.open(file_path) as doc:
        for page_num in range(len(doc)):
            page = doc[page_num]
            text = page.get_text("text")
            if text:
                text_content.append(text)
    return "\n".join(text_content)

def parse_resume_document(file_path: str) -> ParsedResumeData:
    """
    Parses a PDF resume using PyMuPDF and rule-based dictionary matching.
    Handles scanned documents transparently without fake claims.
    """
    raw_text = extract_text_from_pdf(file_path)
    words = raw_text.split()
    word_count = len(words)

    # Detect scanned or image-only PDF
    if word_count < 30:
        return ParsedResumeData(
            raw_word_count=word_count,
            is_scanned=True,
            notes="Document contains fewer than 30 readable text tokens. This PDF appears to be a scanned image or non-OCR document. Please upload a standard text-based PDF or enter skills manually.",
            technical_skills=[],
            soft_skills=[],
            education=[],
            projects=[],
            certifications=[]
        )

    lower_text = raw_text.lower()

    # 1. Email Extraction
    email_match = re.search(r"[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+", raw_text)
    extracted_email = email_match.group(0) if email_match else None

    # 2. Phone Extraction (Supports common 10-digit, +91, and dashed formats)
    phone_match = re.search(r"(?:\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}", raw_text)
    extracted_phone = phone_match.group(0) if phone_match else None

    # 3. Technical Skills Matching (Exact token boundary match)
    matched_tech_skills: Set[str] = set()
    for skill in TECHNICAL_SKILLS_CATALOG:
        pattern = r"\b" + re.escape(skill) + r"\b"
        if re.search(pattern, lower_text):
            # Normalize title casing
            matched_tech_skills.add(skill.title() if len(skill) > 3 else skill.upper())

    # 4. Soft Skills Matching
    matched_soft_skills: Set[str] = set()
    for skill in SOFT_SKILLS_CATALOG:
        pattern = r"\b" + re.escape(skill) + r"\b"
        if re.search(pattern, lower_text):
            matched_soft_skills.add(skill.title())

    # 5. Education Recognition
    education_lines: List[str] = []
    for line in raw_text.splitlines():
        line_clean = line.strip()
        if not line_clean:
            continue
        line_lower = line_clean.lower()
        if any(keyword in line_lower for keyword in EDUCATION_KEYWORDS):
            if len(line_clean) < 120 and line_clean not in education_lines:
                education_lines.append(line_clean)

    # 6. Projects and Certifications boundary search
    projects: List[str] = []
    certifications: List[str] = []
    lines = raw_text.splitlines()
    capture_mode = None

    for line in lines:
        cleaned = line.strip()
        if not cleaned:
            continue
        lower_line = cleaned.lower()

        if any(h in lower_line for h in ["project", "academic projects", "key projects"]):
            capture_mode = "projects"
            continue
        elif any(h in lower_line for h in ["certification", "certifications", "licenses", "courses"]):
            capture_mode = "certifications"
            continue
        elif any(h in lower_line for h in ["experience", "work experience", "skills", "education", "hobbies"]):
            capture_mode = None

        if capture_mode == "projects" and 10 < len(cleaned) < 150:
            if not cleaned.startswith("http") and cleaned not in projects:
                projects.append(cleaned)
        elif capture_mode == "certifications" and 5 < len(cleaned) < 120:
            if cleaned not in certifications:
                certifications.append(cleaned)

    # Candidate Name heuristic (first clean line before email/phone)
    name_candidate = None
    for line in lines[:5]:
        cleaned = line.strip()
        if cleaned and not re.search(r"[@0-9+()|]", cleaned) and len(cleaned.split()) <= 4:
            name_candidate = cleaned
            break

    return ParsedResumeData(
        name=name_candidate,
        email=extracted_email,
        phone=extracted_phone,
        education=education_lines[:5],
        technical_skills=sorted(list(matched_tech_skills)),
        soft_skills=sorted(list(matched_soft_skills)),
        projects=projects[:6],
        certifications=certifications[:5],
        raw_word_count=word_count,
        is_scanned=False,
        notes="Document parsed successfully via PyMuPDF text stream."
    )
