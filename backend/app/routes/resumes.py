import os
import uuid
import json
from pathlib import Path
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.user import User
from app.models.student import StudentProfile, Resume, StudentSkill
from app.schemas.resume import ResumeResponse, ParsedResumeData, ApplySkillsRequest
from app.utils.security import require_student
from app.services.resume_parser import parse_resume_document
from app.config import settings

router = APIRouter(prefix="/resumes", tags=["Resumes"])

UPLOAD_DIRECTORY = Path(settings.UPLOAD_PATH)

@router.post("/upload", response_model=ResumeResponse, status_code=status.HTTP_201_CREATED)
async def upload_resume(
    file: UploadFile = File(...),
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db)
):
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == current_user.id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Student profile not found")

    # 1. Validate File Extension & MIME
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid file format. Only PDF documents are accepted."
        )

    # 2. Read and Validate File Size
    content = await file.read()
    file_size = len(content)
    max_bytes = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024

    if file_size > max_bytes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"File exceeds maximum allowed size of {settings.MAX_UPLOAD_SIZE_MB} MB."
        )

    # 3. Secure File Storage
    safe_filename = f"resume_{profile.id}_{uuid.uuid4().hex[:8]}.pdf"
    file_path = UPLOAD_DIRECTORY / safe_filename
    with open(file_path, "wb") as f:
        f.write(content)

    # 4. PyMuPDF Parsing
    try:
        parsed_data = parse_resume_document(str(file_path))
    except Exception as exc:
        if file_path.exists():
            file_path.unlink()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error reading PDF text layer: {str(exc)}"
        )

    # 5. Commit to Database
    resume_record = Resume(
        profile_id=profile.id,
        filename=file.filename,
        file_path=str(file_path),
        file_size_bytes=file_size,
        extracted_text=None,  # Not duplicating full text in db, metadata saved in parsed_json
        parsed_json=parsed_data.json()
    )
    db.add(resume_record)
    db.commit()
    db.refresh(resume_record)

    return ResumeResponse(
        id=resume_record.id,
        profile_id=resume_record.profile_id,
        filename=resume_record.filename,
        file_size_bytes=resume_record.file_size_bytes,
        parsed_data=parsed_data,
        uploaded_at=resume_record.uploaded_at
    )

@router.get("", response_model=list[ResumeResponse])
def get_resumes(current_user: User = Depends(require_student), db: Session = Depends(get_db)):
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == current_user.id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Student profile not found")

    resumes = db.query(Resume).filter(Resume.profile_id == profile.id).order_by(Resume.uploaded_at.desc()).all()
    
    result = []
    for r in resumes:
        parsed = None
        if r.parsed_json:
            parsed = ParsedResumeData.parse_raw(r.parsed_json)
        result.append(ResumeResponse(
            id=r.id,
            profile_id=r.profile_id,
            filename=r.filename,
            file_size_bytes=r.file_size_bytes,
            parsed_data=parsed,
            uploaded_at=r.uploaded_at
        ))
    return result

@router.get("/{resume_id}", response_model=ResumeResponse)
def get_resume_by_id(resume_id: int, current_user: User = Depends(require_student), db: Session = Depends(get_db)):
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == current_user.id).first()
    resume = db.query(Resume).filter(Resume.id == resume_id, Resume.profile_id == profile.id).first()
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found")

    parsed = ParsedResumeData.parse_raw(resume.parsed_json) if resume.parsed_json else None
    return ResumeResponse(
        id=resume.id,
        profile_id=resume.profile_id,
        filename=resume.filename,
        file_size_bytes=resume.file_size_bytes,
        parsed_data=parsed,
        uploaded_at=resume.uploaded_at
    )

@router.post("/{resume_id}/apply-skills", status_code=status.HTTP_200_OK)
def apply_extracted_skills(
    resume_id: int,
    payload: ApplySkillsRequest,
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db)
):
    """
    Commits reviewed extracted skills into the student's verified profile skill inventory.
    """
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == current_user.id).first()
    resume = db.query(Resume).filter(Resume.id == resume_id, Resume.profile_id == profile.id).first()
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found")

    existing_skill_names = {s.skill_name.lower() for s in profile.skills}
    added_count = 0

    for skill in payload.skills:
        clean_skill = skill.strip()
        if clean_skill and clean_skill.lower() not in existing_skill_names:
            db.add(StudentSkill(
                profile_id=profile.id,
                skill_name=clean_skill,
                skill_type=payload.skill_type,
                proficiency_level="intermediate"
            ))
            existing_skill_names.add(clean_skill.lower())
            added_count += 1

    db.commit()
    return {"message": f"Successfully imported {added_count} skills into student profile."}

@router.delete("/{resume_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_resume(resume_id: int, current_user: User = Depends(require_student), db: Session = Depends(get_db)):
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == current_user.id).first()
    resume = db.query(Resume).filter(Resume.id == resume_id, Resume.profile_id == profile.id).first()
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found")

    # Remove file from disk
    try:
        p = Path(resume.file_path)
        if p.exists():
            p.unlink()
    except Exception:
        pass

    db.delete(resume)
    db.commit()
    return None
