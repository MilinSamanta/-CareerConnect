from typing import List, Dict, Set, Tuple
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.models.job import Job, JobSkill
from app.models.student import StudentSkill
from app.schemas.matching import MatchResult, SkillMarketDemand, RecommendedSkillRoadmap, SkillGapAnalysisResponse

# Curated, authoritative learning references for major technical skills
CURATED_LEARNING_GUIDES = {
    "python": {
        "category": "Programming Languages",
        "url": "https://docs.python.org/3/tutorial/",
        "guide": "Official Python 3 Documentation and interactive tutorial track."
    },
    "sql": {
        "category": "Databases",
        "url": "https://www.postgresql.org/docs/current/tutorial-sql.html",
        "guide": "PostgreSQL Official SQL Tutorial covering queries, joins, and indexing."
    },
    "react": {
        "category": "Frontend Frameworks",
        "url": "https://react.dev/learn",
        "guide": "Official React Documentation covering hooks, components, and state management."
    },
    "docker": {
        "category": "DevOps & Cloud",
        "url": "https://docs.docker.com/get-started/",
        "guide": "Official Docker Engine Getting Started guide for containerization."
    },
    "fastapi": {
        "category": "Backend Frameworks",
        "url": "https://fastapi.tiangolo.com/tutorial/",
        "guide": "FastAPI User Guide covering OpenAPI, Pydantic validation, and dependency injection."
    },
    "javascript": {
        "category": "Programming Languages",
        "url": "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide",
        "guide": "MDN Web Docs JavaScript Guide covering async/await, DOM, and ES6+ features."
    },
    "typescript": {
        "category": "Programming Languages",
        "url": "https://www.typescriptlang.org/docs/handbook/intro.html",
        "guide": "TypeScript Handbook covering static typing, generics, and interfaces."
    },
    "git": {
        "category": "Developer Tools",
        "url": "https://git-scm.com/doc",
        "guide": "Official Pro Git reference book covering branching, rebase, and remote collaboration."
    },
    "aws": {
        "category": "Cloud Computing",
        "url": "https://aws.amazon.com/getting-started/",
        "guide": "AWS Hands-on Cloud Foundations and core computing service tutorials."
    },
    "pandas": {
        "category": "Data Science",
        "url": "https://pandas.pydata.org/docs/getting_started/index.html",
        "guide": "Pandas Official Documentation covering DataFrame manipulation and time series."
    }
}

def normalize_skill(name: str) -> str:
    """Normalize skill name for case-insensitive matching."""
    return name.strip().lower()

def calculate_job_match(student_skills: List[str], job: Job) -> MatchResult:
    """
    Computes deterministic skill match percentage between candidate skills
    and job requirements.
    
    Formula:
    Match Percentage = (Count of Matching Required Skills / Total Required Skills) * 100
    """
    student_set: Set[str] = {normalize_skill(s) for s in student_skills}
    
    required_skills = [s.skill_name for s in job.skills if s.is_required]
    total_required = len(required_skills)

    if total_required == 0:
        # If no skills are marked required, baseline overlap is 100%
        return MatchResult(
            job_id=job.id,
            job_title=job.title,
            company_name=job.company_name,
            location=job.location,
            job_type=job.job_type,
            total_required_skills=0,
            matching_skills=[],
            missing_skills=[],
            match_percentage=100.0,
            coverage_ratio="0/0 (No required skills specified)"
        )

    matching_skills: List[str] = []
    missing_skills: List[str] = []

    for req in required_skills:
        normalized_req = normalize_skill(req)
        if normalized_req in student_set:
            matching_skills.append(req)
        else:
            missing_skills.append(req)

    match_percentage = round((len(matching_skills) / total_required) * 100.0, 1)

    return MatchResult(
        job_id=job.id,
        job_title=job.title,
        company_name=job.company_name,
        location=job.location,
        job_type=job.job_type,
        total_required_skills=total_required,
        matching_skills=matching_skills,
        missing_skills=missing_skills,
        match_percentage=match_percentage,
        coverage_ratio=f"{len(matching_skills)}/{total_required} required skills"
    )

def perform_skill_gap_analysis(student_id: int, db: Session) -> SkillGapAnalysisResponse:
    """
    Analyzes student skills against market demand across all active job postings
    and suggests curated roadmap resources.
    """
    # 1. Fetch student verified skills
    student_skills_query = (
        db.query(StudentSkill.skill_name)
        .join(StudentSkill.profile)
        .filter(StudentSkill.profile.has(user_id=student_id))
        .all()
    )
    student_skills = [s[0] for s in student_skills_query]
    student_set = {normalize_skill(s) for s in student_skills}

    # 2. Compute frequency of required skills across active jobs
    total_active_jobs = db.query(Job).filter(Job.is_active == True).count()
    if total_active_jobs == 0:
        total_active_jobs = 1

    skill_counts = (
        db.query(JobSkill.skill_name, func.count(JobSkill.job_id).label("freq"))
        .join(Job)
        .filter(Job.is_active == True, JobSkill.is_required == True)
        .group_by(JobSkill.skill_name)
        .order_by(func.count(JobSkill.job_id).desc())
        .all()
    )

    market_demands: List[SkillMarketDemand] = []
    missing_critical: List[str] = []

    for skill_name, count in skill_counts:
        pct = round((count / total_active_jobs) * 100.0, 1)
        market_demands.append(SkillMarketDemand(
            skill_name=skill_name,
            frequency_count=count,
            percentage_of_jobs=pct
        ))

        # Check if missing from student
        if normalize_skill(skill_name) not in student_set:
            if skill_name not in missing_critical:
                missing_critical.append(skill_name)

    # 3. Generate Roadmaps for missing skills
    roadmaps: List[RecommendedSkillRoadmap] = []
    for rank, missing_skill in enumerate(missing_critical[:8], start=1):
        norm = normalize_skill(missing_skill)
        guide_info = CURATED_LEARNING_GUIDES.get(norm, {
            "category": "Technical Competency",
            "url": f"https://developer.mozilla.org/en-US/search?q={missing_skill}",
            "guide": f"Structured documentation and reference track for {missing_skill}."
        })

        roadmaps.append(RecommendedSkillRoadmap(
            skill_name=missing_skill,
            category=guide_info["category"],
            market_demand_rank=rank,
            documentation_url=guide_info["url"],
            learning_guide=guide_info["guide"]
        ))

    return SkillGapAnalysisResponse(
        student_verified_skills=student_skills,
        market_in_demand_skills=market_demands[:12],
        missing_critical_skills=missing_critical[:8],
        recommended_roadmaps=roadmaps
    )
