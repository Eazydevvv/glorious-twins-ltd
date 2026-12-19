# Glorious Twins — guest refresh recovery, easy help and Cloudinary setup

## Install this update
Stop Next.js and copy the extracted ZIP files into the existing project,
replacing matching files. Preserve .env.local, node_modules, your staff
account and Firebase project. No new dependencies or Firestore rules.

## Guests can continue without an account
- Typed form details are remembered automatically in sessionStorage in the
  current browser tab (up to two hours since the last edit). Refresh and
  return to the same request; the active fields and service are restored.
  Consent is never remembered and must be checked again. A home-page
  "Continue where you stopped" option links to the most recent draft.
- Submitted jobs remain saved on the server as before. The browser remembers
  the most recent private tracking code for up to 24 hours since last use,
  and refetches the current status when the request or tracking page opens.
  If a response drops after saving, the same tracking code is used to
  recover the job and avoid creating a duplicate.
- No account, cross-device sync or permanent browser history is introduced.
  The feature is for this tab, and storage may be blocked by some browsers.
  Privacy-sensitive official data must still be completed by the applicant
  on that official portal. Never enter passwords, OTPs, NIN or payment
  credentials into the assistance forms.
- Remember controls, Clear saved form and Forget saved tracking code allow
  customers to remove local info. On shared computers turn off remembering
  and forget the tracking code before leaving. Clearing browser storage does
  not remove records from the server. Save the tracking confirmation for
  future access, especially from another device. Browser file selections are
  not retained across refresh; successfully uploaded attachments are.
- Only the most recent draft and tracking code are remembered, not a full
  account history. If a customer needs a different request, use
  "Start another request" and retain the earlier tracking confirmation.

## Easier assistance
Large Call us, WhatsApp / voice note, directions and Ask staff for help
choices are available. Read instructions aloud uses the browser's speech
synthesis, if supported; only static non-personal instructions are read.
Enquiry customers can tap ready-made questions rather than type them.
Required official fields are still validated; if a customer does not know
them, use the help/enquiry option rather than invent information.

## Finish Cloudinary from Windows CMD
The previous check showed all three Cloudinary variables were missing.
The old API secret was disclosed. Create a new key in Cloudinary Console
-> Settings -> API Keys. Disable the exposed key after updating any other
app that uses it. Do NOT send the secret to ChatGPT or put it in GitHub.

From the existing project, run:

    powershell -NoProfile -ExecutionPolicy Bypass -File ".\scripts\configure-cloudinary.ps1"

Press Enter for the existing cloud name dcghseh2p, paste the new API key,
and paste the new secret into the masked prompt. This command pings the
provider, saves only the three Cloudinary variables into the existing
.env.local if authentication succeeds, and leaves GT_UPLOADS_ENABLED=false.
Other Firebase and staff settings are preserved.

Then run:

    npm run check -- --probe --uploads
    node --env-file=.env.local scripts/test-cloudinary-private.mjs

The second command uploads one small generated non-personal PDF as an
authenticated raw asset, verifies the signed download matches its bytes,
checks unsigned URL denial, then removes that exact dummy asset. It costs
one small test upload and associated API requests. It prints no signed
URLs, secrets or customer data. If it reports a cleanup failure, remove
only the named random test asset from Cloudinary.

If signed download fails, investigate account PDF/ZIP delivery settings.
Some Cloudinary plans block these formats by default. Do not turn public
delivery on indiscriminately; keep documents authenticated and repeat all
private delivery and unauthorized denial tests before accepting real files.

After diagnostics pass, set GT_UPLOADS_ENABLED=true temporarily in local
.env.local and restart Next.js. Submit an invented Printing request with a
dummy PDF under Review request; attach selected files after receiving the
tracking code. Then sign in as staff, download the PDF and remove it.
Verify unauthorized attempts are denied. Keep public/production uploads
disabled until privacy notice, retention, authorized access and safe
malware scanning/handling are confirmed. The diagnostic cannot verify
those business processes or the actual deployed site's authorization.
No real Cloudinary credential or upload was used in the assistant's tests.

## Verification
Production build passed. A browser test with dummy catalogue and request
responses covered restoring unfinished forms, remembering the latest
tracking code after submit, tracking page refresh, home resume, opt-out,
consent re-entry, preset enquiry questions and simulated request-response
loss without duplicate creation. Speech is tested through a browser
mock, not a particular real voice. The SDK credentials set and private PDF
probe need to be run on your computer.

## Staff receipt sharing (new)
After confirming actual service payment, staff can choose "Prepare receipt to
send". The server re-checks the active receipt before returning its text,
records a preparation event in staff history, and refuses voided receipts.
Staff can copy the receipt, open the customer's WhatsApp chat, and paste and
send manually. Use Print / save receipt to save a PDF using the browser's
Print -> Save as PDF, then attach it yourself. No receipt details or tracking
code are embedded in the WhatsApp link. No new customer account, automated
WhatsApp delivery or delivery confirmation is added.
