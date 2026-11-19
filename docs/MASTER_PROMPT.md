# MASTER DEVELOPMENT PROMPT — STUDENTPULSE AI

Act as a senior full-stack software engineer, UI/UX designer, Python developer and AI integration specialist.

I want you to build a complete, functional, professional web application named **StudentPulse AI** from scratch.

## 1. Project identity

**Project Name:** StudentPulse AI

**Tagline:** AI-Powered Student Success, Skill & Career Readiness Platform.

**Purpose:**

StudentPulse AI is an integrated student-success platform that helps college students understand their academic performance, identify technical and soft skill gaps, track projects and certifications, prepare for interviews, and receive personalized career improvement recommendations through AI.

The platform should connect academic performance, technical skills, practical experience, interview preparation and career goals in one application.

Do not change the project name or replace its purpose with another project concept.

## 2. Technology stack

Frontend:
- React.js
- Vite
- Tailwind CSS
- React Router
- Axios
- Recharts
- Lucide React icons

Backend:
- Python
- FastAPI
- Pydantic
- SQLAlchemy

Database:
- SQLite

AI:
- Google Gemini API
- Official Google Gen AI Python SDK
- Keep the AI integration modular.

Development:
- VS Code
- Git and GitHub

Use compatible stable package versions and avoid unnecessary dependencies.

## 3. UI/UX design requirements

Use the dashboard reference image attached to this conversation as the primary visual reference.

Create a premium, modern SaaS dashboard.

Visual direction:
- Dark navy sidebar.
- White and very light blue content background.
- Electric blue primary accent.
- Violet and indigo secondary accents.
- Subtle gradients.
- Rounded cards.
- Soft shadows.
- Clean typography.
- Professional charts and visualizations.
- Consistent spacing and alignment.

Avoid:
- Green fitness-themed designs.
- Leaf icons or fitness illustrations.
- Generic admin dashboard templates.
- Excessive animations.
- Crowded layouts.
- Tiny or unreadable text.

Use StudentPulse AI branding with a suitable pulse/wave or student-success icon.

The application must be fully responsive.

## 4. Application modules

### A. Authentication
- Student registration.
- Login and logout.
- Secure password hashing.
- JWT-based authentication.
- Protected application routes.

### B. Student Profile
- Name.
- Email.
- College.
- Degree and course.
- Semester.
- Technical interests.
- Career goal.
- Current skill level.

Allow students to update their information.

### C. Dashboard
Display:
- Indicative Student Readiness Score.
- Academic Average.
- Number of Skills Assessed.
- Projects and Certifications.
- Academic Performance Chart.
- Skill Gap Overview.
- AI Improvement Plan.
- Career Goal.
- Recent Activity.

All displayed metrics must come from actual database records or clearly identified demo data.

### D. Academic Performance Analysis
- Add and edit subjects.
- Enter marks and maximum marks.
- Calculate percentages and averages.
- Identify weaker subjects.
- Display subject-wise performance.
- Display academic performance charts.

Do not use AI to calculate basic numerical statistics.

### E. Skill Gap Analysis
Allow students to:
- Add technical skills.
- Add soft skills.
- Assign a self-assessed proficiency level from 1 to 5.
- Select a target career role.
- Compare current proficiency with required proficiency.
- Identify missing skills.
- Display skill gap charts.

Provide initial career-role templates:
- Python Developer.
- Data Analyst.
- Frontend Developer.

Keep career requirements editable and explain that they are prototype reference benchmarks.

### F. AI Career Roadmap
Integrate Gemini API.

Generate personalized roadmaps using:
- Student profile.
- Academic performance.
- Existing skills.
- Missing skills.
- Career goal.
- Projects and certifications.

The generated plan should contain:
- Priority skills.
- Weekly learning goals.
- Recommended practical projects.
- Learning resources.
- Suggested milestones.
- Progress tracking tasks.

Require structured JSON output from the AI service and validate it before saving.

Do not expose API keys in frontend code.

If the Gemini API is unavailable, show an informative error and provide a clearly labelled deterministic demo recommendation mode. Never pretend that a demo response came from Gemini.

### G. Projects and Certifications
Allow students to:
- Add project titles.
- Add descriptions.
- Add technologies used.
- Add project links.
- Add certifications.
- Update and delete records.

### H. Interview Preparation
- Choose a target job role.
- Generate relevant interview questions.
- Allow students to submit answers.
- Generate constructive AI feedback.
- Display areas for improvement.

### I. Progress Tracking
- Display completed learning tasks.
- Display pending tasks.
- Track roadmap progress.
- Compare initial and latest skill assessments.
- Show improvement charts.

## 5. Student Readiness Score

Implement a transparent, configurable prototype score.

Suggested initial weighting:
- Academic performance: 25%.
- Skill alignment: 35%.
- Projects and experience: 20%.
- Interview preparation: 10%.
- Learning progress: 10%.

Normalize component scores to 0–100.

Handle missing information explicitly rather than silently treating missing values as zero.

Show score components and explain the calculation.

Clearly label this as an indicative prototype readiness score, not a prediction of employability.

## 6. Database requirements

Create appropriate SQLAlchemy models for:
- Students.
- Academic subjects and records.
- Skills.
- Career roles.
- Role skill requirements.
- Projects.
- Certifications.
- Recommendation plans.
- Roadmap tasks.
- Progress records.
- Interview practice sessions.

Use proper primary keys, foreign keys, relationships and timestamps.

Persist data in SQLite.

Implement database initialization and safe seed data.

Seed sample data for demonstration, clearly identify it as demo data, and ensure each student sees only their own records.

## 7. Backend API requirements

Create organized FastAPI routers.

Include endpoints for:
- Authentication.
- Student profile.
- Academic records.
- Skill assessments.
- Career roles.
- Skill gap analysis.
- AI roadmap generation.
- Projects.
- Certifications.
- Interview preparation.
- Progress tracking.
- Dashboard analytics.

Use Pydantic request and response schemas.

Add:
- Input validation.
- Proper HTTP status codes.
- Error handling.
- CORS configuration.
- API documentation through Swagger UI.
- Authentication and authorization checks.

## 8. Security requirements

- Store API keys in backend environment variables.
- Provide a .env.example file.
- Never commit actual API keys.
- Hash passwords.
- Validate all incoming data.
- Protect student records.
- Do not use real student personal information in demo seed data.
- Clearly communicate any AI-generated recommendations as suggestions.

## 9. Testing requirements

Create tests for:
- Registration and login.
- Academic calculations.
- Skill gap calculations.
- Readiness score calculations.
- Database operations.
- Roadmap generation.
- API validation.
- Authorization.

Test both successful and unsuccessful requests.

## 10. Development workflow

Do not attempt to create the entire application in one uncontrolled code-generation operation.

Follow these phases:

Phase 1: Project initialization, folder structure, dependencies and environment setup.

Phase 2: Database design, models and backend foundation.

Phase 3: React design system, navigation, authentication and dashboard UI.

Phase 4: Academic performance and skill gap functionality.

Phase 5: Gemini integration and personalized roadmap.

Phase 6: Projects, certifications, interview preparation and progress tracking.

Phase 7: Frontend/backend integration, testing, bug fixing and polish.

After each phase:
- Explain files created and changed.
- Run relevant tests.
- Check for errors.
- Fix errors before proceeding.
- Explain the commands needed to run the application.

## 11. Quality requirements

Every visible button must perform its intended action.

Every form must validate input.

Every navigation item must open the correct page.

Every chart must use actual data.

Every important operation must persist to the database.

Include loading states, empty states, error messages and success feedback.

Do not use fake functionality or placeholder buttons.

## 12. Final deliverables

Produce:
- Complete frontend application.
- Complete backend application.
- SQLite database setup.
- Gemini API integration.
- Working authentication.
- Responsive UI.
- API documentation.
- Automated tests.
- README with installation instructions.
- .env.example.
- System architecture documentation.
- Database ER diagram documentation.
- API endpoint documentation.

## 13. First instruction

Before writing code:

1. Inspect the current workspace.
2. Present the proposed folder structure.
3. Explain the architecture and data flow.
4. Identify dependencies.
5. Create an implementation checklist.
6. Identify any technical risks.

Then begin Phase 1 only.

Wait for my approval before proceeding to Phase 2.

Remember: Build StudentPulse AI as a complete, usable, demonstrable student-success platform. Prioritize working functionality, clean architecture, maintainability and professional UI over unnecessary complexity.