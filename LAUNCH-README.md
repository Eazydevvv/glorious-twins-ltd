# Glorious Twins — launch update

## Install over your existing project

1. Stop the running development server with Ctrl+C.
2. Back up the project folder. Extract this ZIP and copy its contents into
   C:\Users\USER\Desktop\GloriousTwinsLtd\glorious-twins. Replace matching
   source files. Keep your existing .env.local and node_modules. Do NOT use
   EazyHub's Firebase credentials. Do NOT delete the Firebase database.
3. Open CMD in that project and run:

   ```cmd
   npm run check -- --probe
   npm run build
   npm run dev
   ```

   The dependencies are unchanged. Use npm ci only if the dependencies need
   to be reinstalled. Node 22 or newer is required by package.json.
4. For a catalogue that was customized earlier, make sure these services are
   enabled in /staff/catalog: NYSC exemption certificate (UI DLC), NERD
   registration (applicable categories), DLC application form (UI DLC),
   Affidavit assistance, I Am Alive confirmation. Add the exact service name
   if absent; choose the appropriate approved portal. Existing quotes,
   prices, requests and staff accounts are not automatically overwritten.

## Added forms

* NYSC exemption / part-time exclusion assistance: personal and contact
  information, school history, application route and passport photo checklist.
  Part-time graduates normally use the NYSC Letter of Exclusion route.
  Full-time NYSC remains a separate appointment service; the user did not
  supply a complete full-time form. Staff must confirm the proper route.
* NERD: personal and contact information, programme and institution details,
  supervisor, optional co-supervisor, HOD and document checklist.
* DLC admission: personal and programme details, address and authorized referee
  contact, with passport and O-level result checklist.
* Sensitive official fields are deliberately not collected here: NIN/identity
  verification, signatures, blood group/genotype, disability/health details,
  next-of-kin and in-case-of-death contact records. Original signed certification
  pages and NIN slips stay on the official portal. Applicants must complete
  these steps personally. Only authorized referee/professional contacts may be
  shared. Do not put excluded information in free-text fields or WhatsApp.
* These application forms have fixed required-field and document checklists.
  Staff still control service prices, descriptions, and visibility. Other
  service requirements remain editable. Official websites may change.
* The customer can save a request and obtain a private tracking code, or copy
  their reviewed text and open WhatsApp to send it manually. They can also
  share the public reference after a successful save. WhatsApp-only requests
  do not get a tracking code. No personal details or private tracking code are
  placed in WhatsApp URLs. Files are attached separately; copying text is not
  sending files. No third-party portal autofill/submission is claimed.

## Restore staff access

Visit http://localhost:3000/staff. Enter the existing staff email and click
Forgot password?. Check the inbox and spam folder. Alternatively, in Firebase
Console select glorious-twins-9d115 -> Authentication -> Users, find the
existing staff account, and use its password reset action. The user follows
the emailed link and chooses a new password. This preserves the authorized
UID; do not delete and recreate the user. If a new worker needs access,
create their Firebase Auth user and add their UID to GT_STAFF_UIDS through
the existing setup procedure. No public staff sign-up or password bypass
is enabled.

## Cloudinary

The old API secret was disclosed in chat. In Cloudinary settings -> API Keys,
generate a new key, update your local and hosting variables, then disable
the exposed key. Keep secrets private; do not send them in chat.
Append/update these variables in the existing .env.local (don't duplicate
keys or replace the Firebase settings):

```dotenv
CLOUDINARY_CLOUD_NAME=dcghseh2p
CLOUDINARY_API_KEY=YOUR_NEW_KEY
CLOUDINARY_API_SECRET=YOUR_NEW_SECRET
GT_UPLOADS_ENABLED=false
```

Run npm run check -- --probe --uploads. The diagnostic checks Firebase and
Cloudinary authentication without printing keys or uploading files.
Enabled uploads require all three variables and GT_UPLOADS_ENABLED=true.
Uploads are attached to a saved request using its private tracking code,
not to a public URL. Supported types are PDF, JPG, PNG and NERD project DOCX,
with service-specific types, 3 MB per file and six active files. DOCX receives
basic ZIP structure checks, not malware scanning. Large projects, legacy
.doc files and unusual DOCX packages may need to be handled directly on the
official site. Staff download only through their authorized dashboard.
Do not collect real documents until the private upload, authorized download,
unauthorized denial, removal, retention, and malware scanning/handling
processes have been tested. A public privacy notice and staff authorization
process are also necessary.

## Launch (today if checks pass)

You can launch an enquiries and text-request version with uploads disabled
while testing your private document workflow. Before publishing:
- Check setup and build, try a dummy request and see it in staff dashboard.
  Reset the staff password and check that a non-staff account cannot see jobs.
- Try track, status update, quotations, and the manual WhatsApp handoff.
  Remove any test job according to your admin retention process.
- Confirm the supplied firestore.rules is deployed to this dedicated Firebase
  project; direct client data access should be denied.
- Review the privacy notice, data retention and deletion process with the
  business before accepting real customers. Keep third-party data to the
  minimum necessary. Tell clients who handles their requests and why.
- Confirm the original secret is disabled, and no private keys, JSON service
  account files, or .env.local are committed. Store JSON outside the project.
- Push the code to a private Git repository (check git status first).
- In Vercel, import the repository and use the Next.js preset. Add existing
  Glorious Twins values individually under Project -> Settings -> Environment
  Variables. Include all Firebase public settings, FIREBASE_SERVICE_ACCOUNT_BASE64,
  GT_STAFF_UIDS, GT_RATE_LIMIT_SECRET, GT_APP_ORIGIN (your exact HTTPS site
  origin), and GT_UPLOADS_ENABLED=false. Add rotated Cloudinary keys only as
  private server environment variables. Deploy/redeploy after setting values.
  Add the deployed domain to Firebase Auth authorized domains if needed.
- Immediately repeat live tests on the deployed HTTPS URL with dummy data.
  Do not accept payment or files until the relevant workflows have passed.

## Verification in this update

Production Next.js build and TypeScript checks passed. Local validation tests
passed for all three structured applications, missing required fields,
excluded sensitive field names, contact permission, school dates, PDF/JPG/PNG
and basic DOCX structure. Browser tests used mocked catalogue/request/upload
responses and dummy data at 360, 768 and 1280 pixels, covering the three forms,
prior affidavit/enquiry flow, reviewed WhatsApp text, tracking confirmation,
labelled upload controls and forgot-password UI. No real Firebase login/reset
email or Cloudinary upload/download was performed. The site is not deployed
by this ZIP. Real provider tests, privacy/retention operations and safe
document handling are outstanding launch conditions.
