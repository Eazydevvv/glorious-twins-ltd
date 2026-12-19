# Glorious Twins — Business tools and staff access update

Install this complete ZIP on top of glorious-twins. Preserve .env.local,
node_modules, and the existing Glorious Twins Firebase project. No new
packages or Firestore rules are required. Existing requests retain their
details and quotes; their payment status begins as "No payment recorded".

## 1. Get staff login working first
From Windows CMD in the project, run:

    powershell -NoProfile -ExecutionPolicy Bypass -File ".\scripts\verify-staff-login.ps1"

Enter your *existing authorized staff email*. Type RESET to set a new strong
password (minimum 12 characters) or CHECK to test the password without
changing it. The password prompt is masked. The script verifies the staff UID
against GT_STAFF_UIDS before any reset, checks the Firebase project, updates
the password only in RESET mode, signs in with the configured web API key,
and validates the signed-in user's ID token. Passwords, keys and tokens are
not printed. The temporary environment variables are cleared.

If the script reports Unauthorized UID, confirm that exact existing account
belongs to your dad's authorized employees and correct GT_STAFF_UIDS in
.env.local without removing any other legitimate staff UID. If the browser
credential phase fails, fix the reported Firebase Auth error. A successful
Firestore read only proves Admin/Firestore access, not browser authentication.
If the script passes but the browser fails, restart Next.js, verify that the
browser is at localhost:3000/staff, use the same email and password, and send
the exact auth/... error from the new sign-in screen (not a password or key).
No live account has been reset by the assistant.

## 2. Cloudinary setup
The diagnostic reported all three Cloudinary variables missing. Rotate the
previously disclosed key/secret in Cloudinary, then add the NEW credentials
to the existing .env.local:

    CLOUDINARY_CLOUD_NAME=dcghseh2p
    CLOUDINARY_API_KEY=YOUR_NEW_KEY
    CLOUDINARY_API_SECRET=YOUR_NEW_SECRET
    GT_UPLOADS_ENABLED=false

Run npm run check -- --probe --uploads. It must authenticate successfully.
For a dummy local upload test only, set GT_UPLOADS_ENABLED=true, restart the
server, open a printing or NERD request, fill it with invented information,
click Review request, choose document type and file before saving, then save
the request and click Attach selected files. Files stay in browser memory
until explicitly attached to the saved job. Partial upload failures preserve
the remaining queue in the current browser view. Refresh status before
retrying any uncertain upload. Check staff download and deletion.

Keep live uploads disabled until you've tested authenticated Cloudinary
delivery, authorized download, unauthorized denial, removal, file scanning
& safe handling, privacy notice and retention. File selection/upload limit:
3 MB per file and six active files, with allowed types dependent on service.
Files aren't sent via WhatsApp automatically.

## 3. Business features
- Staff dashboard and application workspace: save a positive service-only
  quotation, then select a payment method and confirm actual receipt of the
  full exact amount. No Paystack/payment verification/bank integration.
  Partial payments are not supported. Never mark an official government or
  institution fee as a Glorious Twins service payment.
- Confirmed receipts are printable/saveable (browser Print -> Save as PDF;
  text download fallback if popup blocked) by staff and customers with
  their private tracking code. No paid record = no receipt.
- Wrong payment record? Supply a correction reason and void the record.
  Voiding is not a refund. Paid quote changes and cancellation are blocked
  until the payment record is dealt with; actual refunds are handled outside
  the app. Audit events persist after a record is voided.
- Download private application as a text file. Handle local exports securely.
  WhatsApp status update opens a draft to the customer's number for staff to
  review and send manually; it is not an automatic WhatsApp notification.
- Per-request activity shows the latest 50 logged events (progress changes,
  payment records/voids, exports and authorized document downloads/removal).
  It records staff UID and email for new events. It does not prove that a
  WhatsApp message was delivered or every offline action performed.
- Business overview shows today's requests, active work and confirmed
  payments recorded today, based on latest 100 loaded requests in Nigeria
  time. Not a complete accounting system, bank balance, profit or full
  historical revenue report. Payment filtering is available.
- Previous service profiles, editable service pricing, requirements,
  tracking, staff/guest privacy boundaries remain in place.

## 4. Verify before launch
    npm run check -- --probe
    npm run build
    npm run dev

Test an invented guest request, staff login, quote, manual test payment,
receipt, status change, activity log and application export; then void the
dummy payment record with a reason. Sign out and verify staff-only operations
are denied. Do not accept real requests until access is verified. Real
Firebase, Cloudinary and deployed hosting have not been exercised by the
assistant. Production build passed, server routes were exercised with
isolated mocked transactions/auth, and browser checks use simulated responses.
See LAUNCH-README.md for existing deployment and privacy steps.
