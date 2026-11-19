# StudentPulse AI demonstration checklist

Use a local copy of the app with the backend and Vite servers running. The browser URLs are `http://localhost:5173` for the application, `http://127.0.0.1:8000/api/health` for health, and `http://127.0.0.1:8000/docs` for interactive API documentation. Use Chrome or Edge DevTools device emulation for the responsive checks if automated browser access is unavailable.

## KIET branding and responsive visual check

- At desktop `1440 × 900`, inspect the login and registration split layout, the contained original KIET wordmark, the campus-photo crop and dark text overlay, and the dashboard welcome banner.
- At tablet `768 × 1024` and mobile `390 × 844`, confirm the auth form remains usable, the campus image does not obscure form text, the dashboard banner stacks cleanly, and no page has horizontal overflow.
- Sign in and open the sidebar at mobile width. Confirm all navigation items, student identity, sign-out, active state, and drawer close control remain visible and usable.
- In DevTools Network, verify `/images/kiet-logo.jpg` and `/images/kiet-campus.jpg` return HTTP 200. The logo should remain contained and undistorted.
- Confirm the text labels the app as an independent student project using KIET University visual context, without suggesting official university endorsement.

## Account and student-first data

- Register a fresh account with a new email address and sign in.
- Confirm the dashboard shows empty states, no fabricated scores, and prompts to add records.
- Open Profile and enter education and career goal details.
- Confirm demo records appear only after signing in to the explicitly configured demo account; the dashboard labels it as demo data.
- Sign out, then confirm the protected workspace redirects to login.

## Academic and skill analysis

- Add an academic subject and two assessment records; edit and delete a record.
- Confirm percentages are calculated from marks and maximum marks and historical charts only appear with enough actual records.
- Select a career role and add/edit a skill assessment from 1 to 5.
- Confirm required levels, gaps, strengths, and improvement prompts reflect the saved records.

## Career roadmap and AI transparency

- Request AI analysis and confirm it references only data entered for the signed-in student.
- Generate a Gemini roadmap when valid API configuration and quota are available.
- Confirm live Gemini errors retain their HTTP category in the UI; retry Gemini explicitly before choosing the separately labeled demo fallback.
- Confirm the saved plan identifies Gemini as its source, and check weekly activities, tasks, milestones, and task progress.
- If Gemini is unavailable, verify the error appears and any optional rule-based plan is explicitly labeled demo; it must not be shown as Gemini output.
- Review recommendations and the data-use explanation in Settings.

## Portfolio and interviews

- Add a planned project with technologies and dates, then update it to in progress and completed; check links, search/filter, edit, and delete confirmation.
- Add and edit a certification; confirm the card says self-reported and does not claim independent verification.
- Generate technical and behavioral interview sets at multiple difficulties.
- Save an answer, request Gemini evaluation, review the rubric and saved feedback, reopen the session, then delete it.
- Confirm interview scores and activity appear in Progress and the dashboard after evaluation.

## Goals, settings, and responsive layout

- Add, edit, update, complete, mark pending, and delete a learning goal.
- Export JSON and verify it contains the current account's records only.
- Test every sidebar link and dashboard quick action.
- At desktop, tablet, and narrow mobile widths, check the mobile drawer, form controls, cards, charts, and project/certification layouts for clipping or horizontal overflow.
- Keyboard-test navigation, form labels, visible focus, dialog close behavior, and confirmation actions.
- Inspect browser console and backend logs for errors during these flows.

## Readiness score notes

The readiness score is an indicative prototype metric, not an employability prediction. It renormalizes the configured 25% academics, 35% skill alignment, 20% projects/experience, 10% interview practice, and 10% learning-progress weights over available components. Missing components are listed instead of treated as zero.
