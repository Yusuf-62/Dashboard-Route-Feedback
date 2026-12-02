# Route Feedback — test report

Date: 2026-12-02

## Automated CI
GitHub Actions passed on the feature branch:
- `npm test`
- `npm run typecheck`
- `npm run build`
- syntax checks for the legacy dashboard scripts

Run: https://github.com/Yusuf-62/Dashboard-Route-Feedback/actions/runs/46803438358

## Supabase database integration checks
All integration checks used synthetic values inside a single transaction and ended with ROLLBACK. No test rows or test users were retained.

- Admin authorization: allowed for a user present in `private.admin_users`.
- Append import: a new fingerprint inserted one row.
- Exact duplicate: repeating the same fingerprint inserted zero rows and counted one duplicate.
- Permanent deletion: deleting the test visit removed it.
- Non-admin authorization: RPC rejected an authenticated user absent from the admin allowlist.
- Post-test verification: `visit_records`, `import_batches`, and the temporary admin allowlist entry all had zero retained test rows.

## Workbook audit
The supplied `Contoh Data.xlsx` was inspected locally:
- Sheet1, 2,829 rows including header, 35 columns.
- 31 expected operational headers present.
- 2,828 non-empty data rows.
- 45,248 formula cells; 53 have no cached result.
- No Day-versus-Tanggal mismatch found in cached values.
- Customer phone/mobile columns and Excel helper columns are excluded from import.

A temporary local copy replaced formulas with cached values only to validate the workbook shape. It was not uploaded to Supabase and was not committed to GitHub. The source workbook must be recalculated with its lookup data available and saved using Paste Special → Values before a real upload.

## Repository security cleanup
- Five public day JSON files have been replaced with empty arrays on all 11 branches.
- All 11 branch refs were force-updated to new root commits with the sanitized snapshots, removing the old branch ancestry from those branch refs.
- This does not guarantee immediate removal from GitHub's internal pull-request refs, cached pages, forks, or existing local clones. GitHub Support may need to purge cached/unreachable objects; users who cloned the repository should re-clone.
- The legacy GitHub Pages dashboard will no longer have its previous JSON data. The new dashboard reads from Supabase.

## Not yet verified
- Browser-level UI and mobile interaction.
- Real login with the administrator account.
- End-to-end upload of a real Paste Values workbook through the deployed Vercel preview.
- Business owner confirmation of the Out of Route formula (retained from legacy source pending confirmation).

Do not merge to production until these remaining checks are completed.
