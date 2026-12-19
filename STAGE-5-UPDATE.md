# Glorious Twins Ltd — Stage 5: live catalogue and application workspace

## Install

This cumulative update can be applied over Stage 3 or Stage 4. It includes the Stage 4 campus/pricing forms and the previous WhatsApp payment updates.

1. Back up your Next.js project.
2. Extract this ZIP. Copy the top-level `app`, `components`, and `lib` folders directly into your existing Glorious Twins project (where package.json is). Allow matching files to be replaced. This package is for the root-level project structure (@/* maps to ./*); it has no src folder. Do not copy the enclosing extracted folder into the project. Keep your existing root-level folders and merge rather than deleting them.
3. Keep your existing layout, global CSS, package.json, Firebase settings, .env.local and staff accounts.
4. Stop the dev server. In Windows CMD, navigate to the folder containing package.json and check `dir lib\catalog-model.ts`. If the file is listed, run:
   ```cmd
   npm run dev
   ```
5. Open http://localhost:3000/staff and sign in.

No new npm packages, environment variables or Firestore rule changes are needed if Stage 3's Firebase Admin and staff setup is already working. The existing deny-all direct-client rules are correct. The public live catalogue now requires the existing server-side Firebase configuration to work. If it cannot be loaded, the site asks customers to reload or use WhatsApp rather than showing stale prices.

## Services & prices

From /staff click Manage services & prices. Every authorized staff account in the existing GT_STAFF_UIDS allowlist can use it.

- Search and filter by academic category.
- Select an existing service. Edit its price, description and requirements. Each transcript type has its own price field; each campus's prices are managed independently.
- Leave a price blank when a service requires a quotation.
- Add a new service: category, unique name, description, requirements, price or quotation, and optional approved application destination. New academic service requests use that category's existing general request fields, while the existing specialist forms (transcripts, DLC course materials, printing) keep their dedicated fields.
- Use the visibility switch to archive or restore a service. Archived services cannot accept new requests. Existing customer records remain available. Service names and categories are fixed after creation to preserve those links.
- Select Save & publish and confirm. Prices / new services appear on new visits or reloads of the public service desk. Existing open forms may need refreshing. The server rejects new requests for services that were hidden meanwhile.
- A saved or accepted customer quotation is not automatically changed by editing the catalogue.

The first catalogue read uses the existing default services and prices if no configuration has been saved yet. The first authorized save creates gtConfiguration/catalog in Firestore. All saves use a revision check and transaction; if another staff member changed the catalogue, refresh before editing again. Each revision records the staff UID and before/after values in the private gtConfiguration/catalog/events subcollection. This is an audit record, not a separate UI audit log. The catalogue is capped at 180 services and the server validates prices, names, lengths and portal selections. No public API can update it directly.

## Application workspace

On /staff, each customer request has Open application. A request-specific page loads the selected request directly from the protected server endpoint. Staff can:

- See the campus, service, transcript selection and customer details already populated in a read-only worksheet.
- Copy individual fields to the correct external form (missing information must be confirmed with the applicant).
- See the saved requirements and download necessary server-protected customer attachments via the existing authorized server route.
- Open the mapped official destination or guidance in another tab.
- Update the request status and customer-visible message without changing its quotation.

A newly created request stores its requirements and approved portal selection. Later price or catalogue edits do not rewrite that snapshot. Earlier requests use the current mapping where their existing category and service match; unmatched legacy services show manual processing rather than guessing a portal.

The app does NOT autofill or submit third-party forms. No supported public UI/DLC/PG transcript integration was verified. This is not an official university registration portal. A browser cannot normally populate a different origin's form; an officially authorized documented integration would be required for that capability. No customer data, tracking code, credentials or payment details are sent in portal URLs; staff copies only necessary information manually, with the applicant's authorization. The applicant controls their own portal login, OTP, biometrics, review and official submission.

For custom services, select from the verified destinations relevant to that category. Built-in portal mappings cannot be changed from the catalogue; this prevents accidental redirects to unrelated or unverified links. If no suitable destination is known, select Manual / in-shop processing and verify the institution first.

## Portal references (checked 18 December 2026)

These destinations are sourced from the official published pages; external forms and payments were not submitted or live-tested.

- Main Campus and affiliate transcripts: https://academic.ui.edu.ng/ — linked from https://ui.edu.ng/content/students-transcript. Affiliate records must reach UI first; see https://ui.edu.ng/content/records-unit.
- Postgraduate transcripts: https://pgcollege.ui.edu.ng/newuipgtranscript/public/index.php — published postgraduate application instructions at https://pgcollege.ui.edu.ng/newuipgtranscript/index.php. If the portal changes, confirm with the Postgraduate College.
- DLC transcripts: https://dlc.ui.edu.ng/contact. UI's Records Unit directs DLC graduates to DLC, not the undergraduate transcript portal.
- DLC student and application portals: https://dlcportal.ui.edu.ng/ and https://modeofstudy.ui.edu.ng/ — https://dlc.ui.edu.ng/news/public-notice-to-applicant-and-learners.
- Main Campus student hub: https://student-portal.ui.edu.ng/login.
- PG applications: https://app.pgcollege.ui.edu.ng/applicationfrontend/.
- Certificates and letters: official office guidance, https://ui.edu.ng/content/examinations-unit-0 (not a verified general certificate application form).
- NERD: https://ned.gov.ng/ — published information at https://von.gov.ng/nerd-unveils-digital-guidelines-for-workers-students-enrolment/.
- NYSC: https://portal.nysc.org.ng/, Senate List https://portal.nysc.org.ng/nysc2/VerifySenateLists.aspx, official certification guidance https://www.nysc.gov.ng/cert.html.
- Remita: https://www.remita.net/ — UI fee guidance at https://ui.edu.ng/content/university-fees-and-mode-online-payment.

## Payments and privacy

No Paystack or automatic payment processing has been added. Published business estimates remain as supplied, but official government and university fees must be paid only through their official payment channels. The postgraduate transcript portal specifically directs applicants to its official payment process; DLC also directs users to designated portals. WhatsApp is for arranging Glorious Twins assistance and delivery charges. When quoting academic or official services, staff must separate official fees from the business charge instead of automatically copying a combined estimate.

Do not collect applicants' passwords, OTPs, card details or unnecessary identity data; do not paste private information into public or unverified sites. Check customer authorization before assisting. Keep uploaded student documents private; see Stage 3 setup and security guidance before enabling real uploads. The existing Firebase direct-client restrictions and server authorization remain in place.

## Test on your computer

1. On /staff/catalog, edit a test price and refresh / and the relevant /request page to check the changed amount.
2. Add a dummy digital service. Submit a dummy guest request and check staff can view it.
3. Open the application workspace for that request. Test the copy buttons and status update.
4. Archive the dummy service, verify it is absent on the public site, and confirm the existing request still tracks.
5. Sign out. Try opening /staff/catalog or an application URL; no private application details should load.
6. Run `npm run build` before deployment.

Use invented data for tests. Do not submit real external applications during testing.

## Verification performed

- TypeScript check and Next.js production build passed.
- Local Firebase Authentication and Firestore emulator tests passed: both authorized staff can edit the catalogue, unauthorized accounts and direct client database access are denied, price revisions and archiving work, stale revisions are rejected, existing quotations are preserved, and customer request access is protected.
- A real browser connected to the local emulators passed sign-in, request-specific workspace and mapped portal checks, workspace status updates, adding a service through the dashboard, updated public catalogue and responsive layouts at 360, 768 and 1280 pixels.
- No live customer requests, external portal submission, payment, or live Firebase/Cloudinary write was attempted. Test harness and credentials are not included.
