from typing import List, Dict, Set, Optional
from urllib.parse import urlparse
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.models.job import Job, JobSkill
from app.models.student import StudentSkill
from app.schemas.matching import (
    LearningResource,
    MatchResult,
    SkillMarketDemand,
    RecommendedSkillRoadmap,
    SkillGapAnalysisResponse,
)

MAX_SKILL_NAME_LENGTH = 80


def is_valid_https_url(url: Optional[str]) -> bool:
    if not url:
        return False
    parsed = urlparse(url.strip())
    return parsed.scheme == "https" and bool(parsed.netloc) and "." in parsed.netloc


def normalize_skill(name: str) -> str:
    """Normalize skill name for case-insensitive matching."""
    return name.strip().lower()


# Curated, authoritative official learning references for common campus technical skills
CURATED_LEARNING_GUIDES: Dict[str, dict] = {
    "python": {
        "category": "Programming Languages",
        "url": "https://docs.python.org/3/tutorial/",
        "guide": "Official Python 3 Documentation and interactive language tutorial.",
        "steps": [
            "Review core data structures (lists, dicts, sets, comprehensions) and functions.",
            "Practice error handling, file I/O, virtual environments, and standard library modules.",
            "Write clean type-annotated modules and unit tests using pytest.",
        ],
        "exercise": "Build a CLI CSV/JSON data validator with unit tests in pytest.",
    },
    "sql": {
        "category": "Databases",
        "url": "https://www.postgresql.org/docs/current/tutorial-sql.html",
        "guide": "PostgreSQL Official SQL Tutorial covering queries, joins, and aggregation.",
        "steps": [
            "Master SELECT filtering, GROUP BY aggregations, and HAVING clauses.",
            "Practice INNER, LEFT, and self-JOIN queries across normalized foreign-key tables.",
            "Understand primary keys, unique constraints, and B-tree indexes with EXPLAIN.",
        ],
        "exercise": "Design a 3-table schema (students, jobs, applications) and query top match rates per department.",
    },
    "postgresql": {
        "category": "Databases",
        "url": "https://www.postgresql.org/docs/current/",
        "guide": "Official PostgreSQL documentation covering schema design, indexing, and administration.",
        "steps": [
            "Learn psql CLI basics, roles, connection strings, and SSL connection modes.",
            "Study transactions (ACID), isolation levels, and foreign-key cascade behavior.",
            "Inspect query plans using EXPLAIN ANALYZE to resolve sequential scan bottlenecks.",
        ],
        "exercise": "Create indexed PostgreSQL tables locally and benchmark a join query before and after indexing.",
    },
    "mysql": {
        "category": "Databases",
        "url": "https://dev.mysql.com/doc/",
        "guide": "Official MySQL Reference Manual for InnoDB tables, SQL syntax, and indexing.",
        "steps": [
            "Review InnoDB storage fundamentals, constraints, and normalized schema design.",
            "Practice multi-table joins, subqueries, and composite indexes.",
            "Learn backup/restore basics with mysqldump and user privilege management.",
        ],
        "exercise": "Model an inventory database with foreign keys and write aggregated reporting queries.",
    },
    "mongodb": {
        "category": "Databases",
        "url": "https://www.mongodb.com/docs/",
        "guide": "Official MongoDB documentation covering document modeling and aggregation pipelines.",
        "steps": [
            "Understand BSON documents, embedded vs. referenced schemas, and CRUD operations.",
            "Build multi-stage aggregation pipelines ($match, $group, $lookup).",
            "Create single-field and compound indexes to optimize frequent filter queries.",
        ],
        "exercise": "Model a job board collection and implement an aggregation pipeline counting openings by location.",
    },
    "redis": {
        "category": "Databases & Caching",
        "url": "https://redis.io/docs/latest/",
        "guide": "Official Redis documentation covering data structures, TTL caching, and pub/sub.",
        "steps": [
            "Learn core Redis types: strings, hashes, lists, sets, and sorted sets.",
            "Implement cache-aside patterns with expiration (TTL) and safe cache invalidation.",
            "Understand persistence trade-offs (RDB snapshots vs. AOF).",
        ],
        "exercise": "Add a TTL-based response cache wrapper around an expensive read query.",
    },
    "react": {
        "category": "Frontend Frameworks",
        "url": "https://react.dev/learn",
        "guide": "Official React Documentation covering components, state, effects, and hooks.",
        "steps": [
            "Master component composition, props, conditional rendering, and list keys.",
            "Manage interactive state cleanly with useState, useMemo, and custom hooks.",
            "Handle side effects, cleanup functions, and loading/error states in useEffect.",
        ],
        "exercise": "Build a searchable, filterable job directory component with accessible modal inspection.",
    },
    "next.js": {
        "category": "Frontend Frameworks",
        "url": "https://nextjs.org/docs",
        "guide": "Official Next.js documentation covering App Router, server/client components, and routing.",
        "steps": [
            "Learn file-based routing, layouts, and server vs. client component boundaries.",
            "Understand data fetching, caching semantics, and dynamic route parameters.",
            "Configure production builds, environment variables, and API route handlers.",
        ],
        "exercise": "Create a two-page Next.js app with dynamic detail routes and loading skeletons.",
    },
    "javascript": {
        "category": "Programming Languages",
        "url": "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide",
        "guide": "MDN Web Docs JavaScript Guide covering closures, async/await, and ES6+ syntax.",
        "steps": [
            "Review lexical scoping, closures, array methods (map/filter/reduce), and modules.",
            "Understand the event loop, Promises, async/await, and error handling with try/catch.",
            "Practice DOM events, fetch API requests, and JSON serialization.",
        ],
        "exercise": "Write an async API client module with request timeout and structured error handling.",
    },
    "typescript": {
        "category": "Programming Languages",
        "url": "https://www.typescriptlang.org/docs/handbook/intro.html",
        "guide": "Official TypeScript Handbook covering static types, interfaces, unions, and generics.",
        "steps": [
            "Define explicit interfaces for API payloads, responses, and component props.",
            "Use union types, type narrowing, and utility types (Partial, Pick, Record).",
            "Configure strict mode (strict: true) and resolve compiler diagnostics cleanly.",
        ],
        "exercise": "Type an existing REST client with discriminated union error responses and generics.",
    },
    "html": {
        "category": "Frontend & Web Standards",
        "url": "https://developer.mozilla.org/en-US/docs/Web/HTML",
        "guide": "MDN Web Docs HTML reference covering semantic landmarks, forms, and accessibility.",
        "steps": [
            "Use semantic landmarks (header, nav, main, section, article, footer) correctly.",
            "Build accessible forms with paired labels, input types, and native validation attributes.",
            "Ensure keyboard navigation order and ARIA attributes for interactive dialogs.",
        ],
        "exercise": "Build a semantic, keyboard-accessible registration form with client validation.",
    },
    "css": {
        "category": "Frontend & Styling",
        "url": "https://developer.mozilla.org/en-US/docs/Web/CSS",
        "guide": "MDN Web Docs CSS reference covering Flexbox, Grid, responsive breakpoints, and layout.",
        "steps": [
            "Master box model sizing, Flexbox alignment, and two-dimensional CSS Grid layouts.",
            "Build responsive mobile-first layouts using media queries without horizontal overflow.",
            "Use custom properties (CSS variables) and accessible focus/hover state styling.",
        ],
        "exercise": "Implement a responsive 2-column dashboard layout that adapts cleanly to 375px mobile viewports.",
    },
    "tailwind css": {
        "category": "Frontend & Styling",
        "url": "https://tailwindcss.com/docs",
        "guide": "Official Tailwind CSS documentation covering utility classes, responsive design, and theming.",
        "steps": [
            "Learn spacing, typography, flex/grid utilities, and responsive prefixes (sm, md, lg).",
            "Configure custom theme tokens (colors, fonts) in tailwind.config.js.",
            "Extract repeated multi-utility patterns into reusable React UI components.",
        ],
        "exercise": "Create a consistent Button, Badge, and Modal component set using custom Tailwind color tokens.",
    },
    "vite": {
        "category": "Frontend Tooling",
        "url": "https://vite.dev/guide/",
        "guide": "Official Vite guide covering dev proxy setup, env variables, and production bundling.",
        "steps": [
            "Configure server.proxy for local API routing and VITE_* environment variables.",
            "Understand static asset handling, ES module bundling, and tree shaking.",
            "Verify production builds locally using vite build and vite preview.",
        ],
        "exercise": "Configure a Vite dev proxy to forward /api calls to a local backend server.",
    },
    "fastapi": {
        "category": "Backend Frameworks",
        "url": "https://fastapi.tiangolo.com/tutorial/",
        "guide": "Official FastAPI User Guide covering routing, Pydantic validation, and dependency injection.",
        "steps": [
            "Define request/response schemas with Pydantic v2 and HTTP status codes.",
            "Use Depends() for database sessions and role-based JWT authentication guards.",
            "Write automated endpoint tests using FastAPI TestClient.",
        ],
        "exercise": "Create a CRUD router with Pydantic validation, role-based dependencies, and pytest coverage.",
    },
    "django": {
        "category": "Backend Frameworks",
        "url": "https://docs.djangoproject.com/en/stable/",
        "guide": "Official Django documentation covering ORM models, migrations, views, and authentication.",
        "steps": [
            "Model relational entities with Django ORM and generate schema migrations.",
            "Configure URL routing, class/function views, and form/serializer validation.",
            "Use Django's built-in authentication, permissions, and test runner.",
        ],
        "exercise": "Build a Django app with models, migrations, admin registration, and view tests.",
    },
    "flask": {
        "category": "Backend Frameworks",
        "url": "https://flask.palletsprojects.com/en/stable/",
        "guide": "Official Flask documentation covering blueprints, request handling, and application factories.",
        "steps": [
            "Structure routes cleanly using Blueprints and the application factory pattern.",
            "Handle JSON payloads, HTTP error handlers, and configuration loading.",
            "Integrate SQLAlchemy and pytest fixtures for endpoint testing.",
        ],
        "exercise": "Implement a modular Flask blueprint API with JSON error handling and pytest tests.",
    },
    "node.js": {
        "category": "Backend Runtime",
        "url": "https://nodejs.org/docs/latest/api/",
        "guide": "Official Node.js API documentation covering modules, streams, fs, and HTTP servers.",
        "steps": [
            "Understand CommonJS vs. ESM modules, environment configuration, and async I/O.",
            "Handle file streams, error-first/Promise patterns, and unhandled rejections.",
            "Build structured REST services and process lifecycle shutdown handlers.",
        ],
        "exercise": "Write a Node.js HTTP service with graceful SIGTERM shutdown and health check endpoint.",
    },
    "express": {
        "category": "Backend Frameworks",
        "url": "https://expressjs.com/en/starter/installing.html",
        "guide": "Official Express documentation covering routing, middleware pipelines, and error handling.",
        "steps": [
            "Organize endpoints with express.Router() and JSON body parsing middleware.",
            "Write authentication/authorization middleware and centralized error handlers.",
            "Validate incoming request parameters and return consistent status codes.",
        ],
        "exercise": "Create an Express API with route middleware, validation, and 404/500 error handlers.",
    },
    "java": {
        "category": "Programming Languages",
        "url": "https://docs.oracle.com/javase/tutorial/",
        "guide": "Official Oracle Java Tutorials covering OOP, Collections, Streams, and concurrency.",
        "steps": [
            "Master OOP principles, interfaces, exceptions, and the Collections framework.",
            "Practice Streams API, Optional, and clean package organization.",
            "Write JUnit tests and manage builds with Maven or Gradle.",
        ],
        "exercise": "Implement a skill-matching engine in Java using Collections and JUnit 5 tests.",
    },
    "spring boot": {
        "category": "Backend Frameworks",
        "url": "https://spring.io/guides",
        "guide": "Official Spring Guides covering REST controllers, Spring Data JPA, and security.",
        "steps": [
            "Build REST endpoints with @RestController and DTO validation.",
            "Persist relational entities using Spring Data JPA repositories.",
            "Secure endpoints with Spring Security and test with MockMvc.",
        ],
        "exercise": "Create a Spring Boot service with JPA entities, service layer, and MockMvc tests.",
    },
    "c++": {
        "category": "Programming Languages",
        "url": "https://en.cppreference.com/w/",
        "guide": "Comprehensive C++ standard library and language reference (cppreference).",
        "steps": [
            "Master STL containers (vector, unordered_map, set) and algorithms.",
            "Understand RAII, smart pointers (unique_ptr, shared_ptr), and references.",
            "Practice time/space complexity analysis on graph and dynamic programming problems.",
        ],
        "exercise": "Implement an LRU cache and a Dijkstra shortest-path solver using STL containers.",
    },
    "c#": {
        "category": "Programming Languages",
        "url": "https://learn.microsoft.com/en-us/dotnet/csharp/",
        "guide": "Official Microsoft C# documentation covering types, LINQ, and async programming.",
        "steps": [
            "Learn C# type system, records, generics, and LINQ query operators.",
            "Master async/await task patterns and dependency injection in .NET.",
            "Write unit tests with xUnit or NUnit.",
        ],
        "exercise": "Build a .NET console or Web API filter service using LINQ and xUnit tests.",
    },
    "go": {
        "category": "Programming Languages",
        "url": "https://go.dev/doc/tutorial/",
        "guide": "Official Go documentation and tutorials covering modules, interfaces, and concurrency.",
        "steps": [
            "Understand Go slices, maps, structs, interfaces, and explicit error returns.",
            "Practice goroutines, channels, and context cancellation.",
            "Build and test packages with go test and net/http.",
        ],
        "exercise": "Build a concurrent URL health checker using goroutines, channels, and context timeouts.",
    },
    "docker": {
        "category": "DevOps & Cloud",
        "url": "https://docs.docker.com/get-started/",
        "guide": "Official Docker Engine Getting Started guide for images, containers, and Compose.",
        "steps": [
            "Write lean multi-stage Dockerfiles with non-root runtime users and .dockerignore.",
            "Understand port mapping, bind mounts vs. named volumes, and environment variables.",
            "Orchestrate an API + PostgreSQL stack locally with Docker Compose.",
        ],
        "exercise": "Containerize a FastAPI app + PostgreSQL database using Dockerfile and compose.yaml.",
    },
    "kubernetes": {
        "category": "DevOps & Cloud",
        "url": "https://kubernetes.io/docs/home/",
        "guide": "Official Kubernetes documentation covering Pods, Deployments, Services, and ConfigMaps.",
        "steps": [
            "Understand cluster architecture, Pods, ReplicaSets, and Deployments.",
            "Expose workloads internally and externally with Services and Ingress.",
            "Configure liveness/readiness probes, resource limits, and Secrets.",
        ],
        "exercise": "Write Deployment and Service YAML manifests for a stateless backend API with health probes.",
    },
    "linux": {
        "category": "Operating Systems & Infrastructure",
        "url": "https://ubuntu.com/tutorials/command-line-for-beginners",
        "guide": "Official Ubuntu Command Line tutorial covering shell navigation, permissions, and processes.",
        "steps": [
            "Practice filesystem navigation, file permissions (chmod/chown), and piping/redirection.",
            "Inspect running processes, open ports, and system logs (ps, ss, journalctl, grep).",
            "Write basic Bash automation scripts with exit-code checks.",
        ],
        "exercise": "Write a shell script that monitors a local service port and archives rotated log files.",
    },
    "bash": {
        "category": "Operating Systems & Scripting",
        "url": "https://www.gnu.org/software/bash/manual/",
        "guide": "Official GNU Bash Reference Manual covering shell scripting, quoting, and pipelines.",
        "steps": [
            "Learn strict scripting modes (set -euo pipefail), safe quoting, and conditionals.",
            "Chain text processing commands (grep, awk, sed, sort) cleanly.",
            "Automate build and backup tasks using functions and exit codes.",
        ],
        "exercise": "Create a Bash deployment pre-check script verifying env vars and service health.",
    },
    "git": {
        "category": "Developer Tools",
        "url": "https://git-scm.com/doc",
        "guide": "Official Git documentation and Pro Git book covering branching, rebasing, and merging.",
        "steps": [
            "Master clean commit history, feature branches, and resolving merge conflicts.",
            "Practice interactive staging (git add -p), stash, diff, and revert safely.",
            "Collaborate with pull requests, remote tracking branches, and .gitignore hygiene.",
        ],
        "exercise": "Simulate a two-branch feature workflow, resolve a merge conflict, and verify git log.",
    },
    "github": {
        "category": "Developer Tools",
        "url": "https://docs.github.com/en",
        "guide": "Official GitHub documentation covering pull requests, branch protection, and Actions.",
        "steps": [
            "Structure clear pull requests, code reviews, and issue tracking workflows.",
            "Configure branch protection rules and secret scanning hygiene.",
            "Automate test and lint checks using GitHub Actions workflows.",
        ],
        "exercise": "Set up a GitHub Actions workflow that runs pytest and tsc on every pull request.",
    },
    "ci/cd": {
        "category": "DevOps & Automation",
        "url": "https://docs.github.com/en/actions",
        "guide": "Official GitHub Actions documentation for automated build, test, and deployment pipelines.",
        "steps": [
            "Define workflow triggers (push, pull_request), jobs, and dependency caching.",
            "Run automated test suites and static type checks before deployment.",
            "Manage environment secrets and deployment gating safely.",
        ],
        "exercise": "Create a CI pipeline YAML that installs dependencies, runs tests, and builds production assets.",
    },
    "aws": {
        "category": "Cloud Computing",
        "url": "https://aws.amazon.com/getting-started/",
        "guide": "Official AWS Getting Started resource center for compute, storage, IAM, and networking.",
        "steps": [
            "Learn IAM least-privilege roles, policies, and secure credential management.",
            "Understand VPC networking, EC2/ECS compute, S3 object storage, and RDS.",
            "Monitor logs and resource budgets with CloudWatch and billing alerts.",
        ],
        "exercise": "Design a least-privilege IAM policy allowing an app service read/write access to one S3 prefix.",
    },
    "azure": {
        "category": "Cloud Computing",
        "url": "https://learn.microsoft.com/en-us/azure/",
        "guide": "Official Microsoft Azure documentation for cloud compute, storage, and managed databases.",
        "steps": [
            "Understand Azure resource groups, RBAC, and managed identities.",
            "Deploy web services via App Service or Container Apps with managed PostgreSQL.",
            "Configure Application Insights telemetry and key vault secret references.",
        ],
        "exercise": "Outline an Azure App Service + Key Vault architecture using managed identity access.",
    },
    "gcp": {
        "category": "Cloud Computing",
        "url": "https://cloud.google.com/docs",
        "guide": "Official Google Cloud documentation covering Cloud Run, IAM, and Cloud SQL.",
        "steps": [
            "Learn IAM service accounts, project isolation, and Secret Manager.",
            "Deploy containerized APIs on Cloud Run connected to Cloud SQL.",
            "Inspect request traces and logs in Cloud Logging.",
        ],
        "exercise": "Write a Cloud Run service configuration connecting via IAM to Cloud SQL.",
    },
    "pandas": {
        "category": "Data Science & Analytics",
        "url": "https://pandas.pydata.org/docs/getting_started/index.html",
        "guide": "Official Pandas documentation covering DataFrames, filtering, grouping, and joins.",
        "steps": [
            "Load CSV/SQL datasets into DataFrames and inspect missing/duplicate values.",
            "Perform vectorized filtering, groupby aggregations, and merge/join operations.",
            "Export clean summary tables and verify data types.",
        ],
        "exercise": "Clean a sample placement CSV dataset and compute department placement rates with groupby().",
    },
    "numpy": {
        "category": "Data Science & Analytics",
        "url": "https://numpy.org/doc/stable/",
        "guide": "Official NumPy documentation covering ndarrays, broadcasting, and vectorized math.",
        "steps": [
            "Understand array shapes, slicing, dtypes, and broadcasting rules.",
            "Replace Python loops with vectorized mathematical aggregations.",
            "Combine NumPy arrays seamlessly with Pandas and scikit-learn.",
        ],
        "exercise": "Implement cosine similarity across candidate-job skill matrices using NumPy vectorization.",
    },
    "excel": {
        "category": "Data Analytics & Productivity",
        "url": "https://support.microsoft.com/en-us/excel",
        "guide": "Official Microsoft Excel support and formula/PivotTable training reference.",
        "steps": [
            "Master lookup and conditional functions (XLOOKUP/VLOOKUP, COUNTIFS, SUMIFS, IF).",
            "Build PivotTables and PivotCharts to summarize multi-dimensional records.",
            "Apply data validation, conditional formatting, and clean tabular structuring.",
        ],
        "exercise": "Create a placement tracking workbook using XLOOKUP, COUNTIFS, and a department PivotTable.",
    },
    "power bi": {
        "category": "Business Intelligence & Analytics",
        "url": "https://learn.microsoft.com/en-us/power-bi/",
        "guide": "Official Microsoft Power BI documentation covering Power Query, star schemas, and DAX.",
        "steps": [
            "Clean and shape relational sources with Power Query transformations.",
            "Design clean star-schema relationships between fact and dimension tables.",
            "Write DAX measures (CALCULATE, DIVIDE, DISTINCTCOUNT) for executive KPIs.",
        ],
        "exercise": "Build a 2-page placement KPI dashboard using star-schema tables and DAX conversion measures.",
    },
    "tableau": {
        "category": "Business Intelligence & Analytics",
        "url": "https://www.tableau.com/learn/training",
        "guide": "Official Tableau training resources covering calculated fields, filters, and dashboards.",
        "steps": [
            "Connect relational tables and distinguish dimensions vs. measures.",
            "Create calculated fields, parameters, and interactive dashboard filter actions.",
            "Choose clear charts (bar, line, scatter) avoiding cluttered visual encodings.",
        ],
        "exercise": "Create an interactive Tableau dashboard filtering placement trends by graduation year and branch.",
    },
    "rest api": {
        "category": "API & Web Architecture",
        "url": "https://developer.mozilla.org/en-US/docs/Web/HTTP",
        "guide": "MDN HTTP documentation covering methods, status codes, headers, and caching.",
        "steps": [
            "Design resource-oriented endpoints using proper HTTP verbs (GET, POST, PUT, PATCH, DELETE).",
            "Return accurate HTTP status codes (200, 201, 204, 400, 401, 403, 404, 422).",
            "Implement pagination, filtering, authentication headers, and OpenAPI docs.",
        ],
        "exercise": "Document and test a paginated REST resource with consistent 4xx error responses.",
    },
    "graphql": {
        "category": "API & Web Architecture",
        "url": "https://graphql.org/learn/",
        "guide": "Official GraphQL specification guide covering schemas, queries, mutations, and resolvers.",
        "steps": [
            "Design strongly-typed GraphQL SDL schemas with queries and mutations.",
            "Implement resolvers avoiding N+1 queries using batching (DataLoader).",
            "Handle authorization and structured input validation cleanly.",
        ],
        "exercise": "Define a GraphQL schema for jobs and applications with nested skill resolvers.",
    },
    "nginx": {
        "category": "Web Infrastructure",
        "url": "https://nginx.org/en/docs/",
        "guide": "Official NGINX documentation covering reverse proxying, TLS, and static file serving.",
        "steps": [
            "Configure static SPA serving with try_files fallback to index.html.",
            "Set up reverse_proxy forwarding headers (Host, X-Real-IP, X-Forwarded-Proto).",
            "Configure TLS, gzip compression, and security headers.",
        ],
        "exercise": "Write an NGINX server block serving a React dist/ build and proxying /api to port 8000.",
    },
}

CANONICAL_SKILL_IDS: Dict[str, str] = {}
CANONICAL_DISPLAY_NAMES: Dict[str, str] = {
    "python": "Python",
    "sql": "SQL",
    "postgresql": "PostgreSQL",
    "mysql": "MySQL",
    "mongodb": "MongoDB",
    "redis": "Redis",
    "react": "React",
    "next.js": "Next.js",
    "javascript": "JavaScript",
    "typescript": "TypeScript",
    "html": "HTML",
    "css": "CSS",
    "tailwind css": "Tailwind CSS",
    "vite": "Vite",
    "fastapi": "FastAPI",
    "django": "Django",
    "flask": "Flask",
    "node.js": "Node.js",
    "express": "Express",
    "java": "Java",
    "spring boot": "Spring Boot",
    "c++": "C++",
    "c#": "C#",
    "go": "Go",
    "docker": "Docker",
    "kubernetes": "Kubernetes",
    "linux": "Linux",
    "bash": "Bash",
    "git": "Git",
    "github": "GitHub",
    "ci/cd": "CI/CD",
    "aws": "AWS",
    "azure": "Azure",
    "gcp": "GCP",
    "pandas": "Pandas",
    "numpy": "NumPy",
    "excel": "Excel",
    "power bi": "Power BI",
    "tableau": "Tableau",
    "rest api": "REST API",
    "graphql": "GraphQL",
    "nginx": "NGINX",
}


def _register_curated_aliases(canonical_id: str, aliases: List[str], guide: dict) -> None:
    """Register one shared curated guide under multiple normalized aliases."""
    guide_with_id = {**guide, "canonical_id": canonical_id}
    CANONICAL_DISPLAY_NAMES[canonical_id] = aliases[0]
    for alias in aliases:
        norm = normalize_skill(alias)
        CURATED_LEARNING_GUIDES[norm] = guide_with_id
        CANONICAL_SKILL_IDS[norm] = canonical_id


PROBLEM_SOLVING_GUIDE: dict = {
    "category": "Algorithms & Problem Solving",
    "url": "https://runestone.academy/ns/books/published/pswadsup/index.html",
    "guide": (
        "Structured beginner-to-intermediate DSA & problem-solving path covering Big-O complexity, "
        "arrays, hashing, recursion, core data structures, and recurring algorithmic patterns."
    ),
    "steps": [
        "Problem-solving fundamentals: Read constraints carefully, identify edge cases (empty input, duplicates, negative values, bounds), and trace small inputs manually before coding.",
        "Time and space complexity: Evaluate Big-O runtime and auxiliary memory for loops, nested scans, sorting passes, and call stacks across O(1), O(log n), O(n), O(n log n), and O(n^2).",
        "Arrays and strings: Practice in-place index manipulation, prefix sums, character frequency counting, and linear string construction without quadratic concatenation.",
        "Searching and sorting: Implement linear search, binary search (exact lookup and lower/upper boundaries using bisect invariants), merge sort, quicksort basics, and custom sort keys.",
        "Hash maps and sets: Use dictionaries/hash tables and sets for O(1) average lookup, deduplication, frequency maps (Counter), key grouping, and complement checks.",
        "Recursion: Define clear base cases and state transitions, bound recursion stack depth, and practice backtracking over subsets, permutations, and grid search.",
        "Basic data structures: Build and apply linked lists, stacks (bracket matching, monotonic stack), queues/deques (collections.deque for FIFO & BFS), priority queues (heapq), and binary trees.",
        "Common algorithmic patterns: Solve unseen problems using two pointers, sliding window, fast/slow pointers, BFS/DFS traversal, and introductory divide-and-conquer / memoization.",
    ],
    "exercise": (
        "Implement and test four progressive challenges: (1) Two-Sum & anagram grouping with a hash map "
        "(expected: O(n) runtime across empty, negative, and duplicate inputs); (2) Binary search first/last "
        "position on sorted lists (expected: O(log n) lookup with boundary assertions); (3) Valid parentheses & "
        "non-mutating subset recursion (expected: 2^n unique subsets and linear bracket validation); and "
        "(4) Top-K frequent elements via heapq plus shortest grid path via collections.deque BFS (expected: minimum hop count or -1 when unreachable)."
    ),
    "exercises": [
        "Arrays & Hash Maps — Implement Two-Sum and Longest Substring Without Repeating Characters. Expected outcome: O(n) single-pass solutions passing edge cases (empty input, duplicates, negative values).",
        "Searching & Two Pointers — Implement binary search lower/upper bounds and sorted pair sum without nesting scans. Expected outcome: O(log n) binary search and O(n) two-pointer scan with zero out-of-bounds errors.",
        "Recursion & Sorting — Write recursive Merge Sort and a non-mutating backtracking subset generator. Expected outcome: deterministic O(n log n) ascending output and exact 2^n subsets verified against test cases.",
        "Stacks, Queues, Heaps & Patterns — Build a stack bracket validator, a heapq Top-K frequency selector, and a collections.deque BFS shortest-path solver on an unweighted grid. Expected outcome: exact min-step count (or -1 if unreachable) without O(n) list.pop(0) overhead.",
    ],
    "resources": [
        {
            "title": "Problem Solving with Algorithms and Data Structures using Python",
            "url": "https://runestone.academy/ns/books/published/pswadsup/index.html",
            "source": "Runestone Academy",
        },
        {
            "title": "VisuAlgo — Interactive Data Structure & Algorithm Visualizations",
            "url": "https://visualgo.net/en",
            "source": "VisuAlgo (NUS)",
        },
        {
            "title": "MIT OCW 6.006: Introduction to Algorithms (Spring 2020)",
            "url": "https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/",
            "source": "MIT OpenCourseWare",
        },
        {
            "title": "Python Docs: collections (deque, Counter, defaultdict)",
            "url": "https://docs.python.org/3/library/collections.html",
            "source": "Python Documentation",
        },
        {
            "title": "Python Docs: bisect (Binary Search / Bisection Algorithms)",
            "url": "https://docs.python.org/3/library/bisect.html",
            "source": "Python Documentation",
        },
        {
            "title": "Python Docs: heapq (Heap Queue / Priority Queue)",
            "url": "https://docs.python.org/3/library/heapq.html",
            "source": "Python Documentation",
        },
    ],
}

_register_curated_aliases(
    canonical_id="problem_solving",
    aliases=[
        "Problem Solving",
        "Problem-Solving",
        "Data Structures and Algorithms",
        "Data Structures & Algorithms",
        "DSA",
        "Algorithmic Problem Solving",
        "Data Structures",
        "Algorithms",
        "Competitive Programming",
    ],
    guide=PROBLEM_SOLVING_GUIDE,
)

for _canon_id, _alias_group in [
    ("postgresql", ["PostgreSQL", "Postgres"]),
    ("react", ["React", "React.js"]),
    ("html", ["HTML", "HTML5"]),
    ("css", ["CSS", "CSS3"]),
    ("tailwind css", ["Tailwind CSS", "Tailwind"]),
    ("go", ["Go", "Golang"]),
    ("gcp", ["GCP", "Google Cloud"]),
]:
    _base = CURATED_LEARNING_GUIDES.get(_alias_group[0].lower())
    if _base:
        _register_curated_aliases(_canon_id, _alias_group, _base)


def get_canonical_guide_key(skill_name: str) -> str:
    """Resolve aliases to one canonical key so equivalent skills do not duplicate roadmap cards."""
    norm = normalize_skill(skill_name)
    return CANONICAL_SKILL_IDS.get(norm, norm)


def resolve_display_name_for_key(roadmap_key: str) -> str:
    """Resolve a canonical roadmap key back to a clean display label."""
    if roadmap_key in CANONICAL_DISPLAY_NAMES:
        return CANONICAL_DISPLAY_NAMES[roadmap_key]
    return roadmap_key.strip()


def build_step_ids(step_count: int) -> List[str]:
    """Generate deterministic step identifiers (step-1 .. step-N) for a roadmap."""
    return [f"step-{idx}" for idx in range(1, step_count + 1)]


def build_roadmap_for_skill(skill_name: str, rank: int) -> RecommendedSkillRoadmap:
    """
    Build a structured roadmap entry for a single skill using curated official/educational
    documentation when available, without inventing fake URLs for uncurated skills.
    """
    raw_clean = skill_name.strip()
    clean_name = CANONICAL_DISPLAY_NAMES[raw_clean.lower()] if raw_clean.lower() == "problem_solving" else raw_clean
    norm = normalize_skill(clean_name)
    canonical_key = get_canonical_guide_key(clean_name)
    curated = CURATED_LEARNING_GUIDES.get(norm)

    if curated and is_valid_https_url(curated.get("url")):
        valid_resources = [
            LearningResource(
                title=res["title"],
                url=res["url"],
                source=res["source"],
            )
            for res in curated.get("resources", [])
            if is_valid_https_url(res.get("url"))
        ]
        steps = list(curated.get("steps", []))
        return RecommendedSkillRoadmap(
            skill_name=clean_name,
            roadmap_key=canonical_key,
            category=curated["category"],
            market_demand_rank=rank,
            documentation_url=curated["url"],
            learning_guide=curated["guide"],
            learning_steps=steps,
            step_ids=build_step_ids(len(steps)),
            practical_exercise=curated.get("exercise"),
            practical_exercises=list(curated.get("exercises", [])),
            additional_resources=valid_resources,
            is_curated=True,
        )

    fallback_steps = [
        f"Review core terminology, setup, and foundational concepts of {clean_name}.",
        f"Follow a structured starter guide from the official {clean_name} vendor or project docs.",
        f"Verify competency by applying {clean_name} in a small, testable project module.",
    ]
    return RecommendedSkillRoadmap(
        skill_name=clean_name,
        roadmap_key=canonical_key,
        category="Technical Competency",
        market_demand_rank=rank,
        documentation_url=None,
        learning_guide=(
            f"No curated official link is registered for '{clean_name}' yet. "
            f"Study the core concepts, syntax/tooling fundamentals, and build a small applied sample."
        ),
        learning_steps=fallback_steps,
        step_ids=build_step_ids(len(fallback_steps)),
        practical_exercise=f"Create a focused mini-project or documented note demonstrating {clean_name}.",
        practical_exercises=[],
        additional_resources=[],
        is_curated=False,
    )


def build_roadmaps_for_skills(skills: List[str]) -> List[RecommendedSkillRoadmap]:
    """
    Generate roadmaps for an explicit list of skill names (e.g. missing skills from a job),
    without applying the global top-8 cap. Sanitizes, ignores invalid tokens, and deduplicates aliases.
    """
    roadmaps: List[RecommendedSkillRoadmap] = []
    seen_canonical: Set[str] = set()

    for raw in skills:
        clean = raw.strip()
        if not clean or len(clean) > MAX_SKILL_NAME_LENGTH:
            continue
        canonical_key = get_canonical_guide_key(clean)
        if canonical_key in seen_canonical:
            continue
        seen_canonical.add(canonical_key)
        roadmaps.append(build_roadmap_for_skill(clean, rank=len(roadmaps) + 1))

    return roadmaps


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
            coverage_ratio="0/0 (No required skills specified)",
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
        coverage_ratio=f"{len(matching_skills)}/{total_required} required skills",
    )


def perform_skill_gap_analysis(student_id: int, db: Session) -> SkillGapAnalysisResponse:
    """
    Analyzes student skills against market demand across all active job postings
    and suggests curated roadmap resources.
    """
    student_skills_query = (
        db.query(StudentSkill.skill_name)
        .join(StudentSkill.profile)
        .filter(StudentSkill.profile.has(user_id=student_id))
        .all()
    )
    student_skills = [s[0] for s in student_skills_query]
    student_set = {normalize_skill(s) for s in student_skills}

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
        market_demands.append(
            SkillMarketDemand(
                skill_name=skill_name,
                frequency_count=count,
                percentage_of_jobs=pct,
            )
        )

        if normalize_skill(skill_name) not in student_set:
            if skill_name not in missing_critical:
                missing_critical.append(skill_name)

    roadmaps = build_roadmaps_for_skills(missing_critical)[:8]

    return SkillGapAnalysisResponse(
        student_verified_skills=student_skills,
        market_in_demand_skills=market_demands[:12],
        missing_critical_skills=missing_critical[:8],
        recommended_roadmaps=roadmaps,
    )
