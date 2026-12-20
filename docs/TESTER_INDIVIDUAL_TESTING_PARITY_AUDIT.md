# Tester Individual Testing — UI and Feature Parity Audit

Base: `main` at the time this branch was created.

## User requirement

The **Tester Mode → Individual Testing** workspace should match the normal Gradly student workspace in UI, navigation, and student-facing capabilities. Tester-specific identity and data isolation must remain intact.

## Current architecture found

- Normal student workspace: `gradly-v2/src/features/dashboard/StudentPlatform.tsx` and `StudentPlatform.css`.
- Tester Individual Testing workspace: `gradly-ecosystem/src/pages/tester/TesterWorkspace.tsx`, `TesterStudentPlatform.tsx`, and `TesterStudentPlatform.css`.
- The tester route renders a separate, independently maintained student-platform implementation. It is not currently rendering the normal student platform.
- Tester workspace creates a temporary profile and storage prefix in `sessionStorage`, which is an important isolation boundary and must be preserved.

## Confirmed parity risks

1. **Two independently maintained platform implementations.** UI and feature changes made to the normal student platform do not automatically reach the tester copy.
2. **Different feature composition.** The normal platform imports `StudentDashboardHome`, `StudentSoundEffects`, `GuestOnboarding`, `StudentOnlineResultSync`, `EventsHolidaysCalendar`, `JoinGradlyTeam`, and `SettingsCenter`. The tester platform currently uses its own dashboard boost and tester-specific online result sync components.
3. **Different navigation section models.** The normal platform's section model includes `joinTeam` and `downloadApp`; the tester copy instead has `profile` and `academicManagement`. These need an explicit mapping to the current student experience.
4. **Styling drift.** The normal student stylesheet and tester stylesheet are separate and substantially different in size, so visual changes can drift even where class names overlap.

## Required implementation approach

- Treat the normal student platform as the source of truth for visual structure, navigation, labels, cards, responsive behavior, dialogs, and student-facing feature entry points.
- Keep a tester-specific adapter for identity, temporary profile initialization, session exit, and isolated persistence.
- Route all tester reads/writes through the tester adapter or an explicitly isolated namespace. Never silently fall back to a real student's account, local storage, or production academic record.
- Keep privileged tester-only tools (for example Ultra Testing) outside the Individual Testing student workspace.
- Do not merge tester changes into `main` until the student and tester experiences have been compared and the project builds successfully.

## Validation checklist

- [ ] Dashboard layout and cards match the normal student experience.
- [ ] Sidebar/menu order, labels, icons, active states, and mobile navigation match.
- [ ] SGPA, CGPA, what-if, planners, trackers, and grade/result workflows are present and behave consistently.
- [ ] Academic profile, academic management, settings, events, communities, assistant, and other current student-facing sections have intentional parity or a documented tester-safe equivalent.
- [ ] Modals, forms, empty states, loading states, errors, and responsive layouts match.
- [ ] Tester data remains isolated across refresh, navigation, and exit/re-entry.
- [ ] Tester operations cannot create or mutate real student records.
- [ ] TypeScript build and relevant tests pass.

## Important status

This commit records the source-code audit and parity requirements only. It does **not** claim that UI or feature parity has been implemented. The next implementation step is to consolidate shared presentation/feature components while retaining the tester-specific isolated data adapter.
