# Frontend V2 integration review

The provider/admin V2 branch is based on main at 26c8a86 and rewrites the src tree. Its original report is retained in v2-frontend-report.md. The integration keeps the new provider/admin/onboarding and guest UI, and ports the later customer features into the V2 component structure. No backend files or DB migrations are changed.

- Customer dashboard and navigation, family profiles, favorites/recent providers, spending and receipts, rebook drafts, recipient and family-history filtering, and customer-only chatbot restored.
- Booking wizard preserves recipient family ID, context from discovery and rebook drafts; rebooking requires a fresh appointment.
- Customer-only navigation and support widget, mobile widget positioned above bottom tabs, bounded session cleanup.
- Reviewed the changed routes, API contracts, role guards and main-branch overlap. Most V2 code is unchanged from Claude's branch.

Verification: combined frontend production build (TypeScript + Vite), backend build/lint and 70 non-database tests passed. The 66 database-dependent tests were skipped (no available disposable PostgreSQL in this environment). Browser smoke test could not launch because the installed Chromium wrapper has no executable. Claude's original E2E report is separate, not a fresh test result for this merge.

Known follow-up issues from Claude's report: suspended providers may require a workspace demo document to re-approve; application documents are not currently shared with workspace; request views omit provider business name/type; reviews lack a read endpoint; audit entries show IDs. These are pre-existing backend limitations and are not changed in this integration.
