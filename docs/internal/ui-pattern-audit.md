# UI pattern audit — tabbed pages

Status: not started. Revisit when told to.

## Task

Some tenant pages that show tabs build their own one-off tab switcher
(pill buttons, custom `Box` rows, etc.) instead of the established pattern:
a single `ParentCard` whose `title` slot holds MUI `Tabs`/`Tab` with a
bottom divider, and the active tab's content rendered directly inside that
same card. Reference implementation:
`src/pages/tenant/class-register/ClassRegister.jsx`.

Go through the tenant pages, find every page with tabs that doesn't already
follow this pattern, and convert it to match `ClassRegister.jsx` exactly
(Tabs in the card header, content in the card body, no separate pill-button
row above the card).

## Known instances to fix

- `src/pages/tenant/finance/payroll/SalaryStructure/index.jsx` — already
  fixed, now matches the `ClassRegister` pattern (Grade Structure / Grade
  Assignment tabs).
- `src/pages/tenant/finance/payroll/PayrollProcessing/index.jsx` — already
  fixed; the 5-step wizard stepper now sits in the card header (bottom
  divider) the same way, with all 5 steps rendered inside that one card.
- `src/pages/tenant/finance/payroll/Reports/index.jsx` — built using the
  `ClassRegister` pattern from the start (Payroll Overview / Payment Report
  & Advice / Staff Payslip Access tabs).
- `src/pages/tenant/school-setup/CalendarPage.jsx` — already fixed when the
  new "Weekly Activity & Roster" tab was added (Calendar Setup / Holiday
  Setup / Weekly Activity & Roster).
- (others not yet surveyed)
