# Glorious Twins Ltd — complete Next.js project

This is the complete, reconstructed Glorious Twins service desk, not an update that depends on earlier ZIPs. It includes the root-level app, components, lib, scripts, build configuration, pinned package versions and Firestore rules. It does not contain any private credentials, installed node_modules, Git history, or database exports.

## Start on Windows (VS Code CMD)

1. Stop the old Next.js server (Ctrl+C). Keep the old folder as a backup.
2. Extract the ZIP into a NEW folder. Open the extracted `glorious-twins-complete` folder in VS Code. You must see package.json, app, components, and lib directly in that folder, without a src folder.
3. Copy ONLY your existing Glorious Twins `.env.local` from the old project into the new folder. Do NOT use EazyHub's configuration. Your existing request records, staff accounts and catalogue are in Firebase, not in the project folder; keep using the same Glorious Twins Firebase project.
4. In CMD:
   ```cmd
   npm ci
   npm run check
   npm run dev
   ```
   Use Node.js 22 or later. This archive pins Next.js 16.5.3 and includes a compatible next.config.ts. It disables Cache Components and Partial Prefetching, both of which conflicted with the earlier dynamic API route settings.
5. Open http://localhost:3000. Visit http://localhost:3000/api/catalog — if configured, it returns JSON containing the public catalogue. Staff sign-in is at http://localhost:3000/staff. A customer can track a job at http://localhost:3000/track.

If the port is not 3000, stop the other development server or set GT_APP_ORIGIN to the exact running origin and restart. The server checks origins before accepting changes.

## Firebase setup (only if missing)

The simple Firebase web config does NOT grant the server access to Firestore. If npm run check reports missing Admin settings, or /api/catalog reports that the request desk is awaiting server setup:

1. Firebase Console → Glorious Twins project (`glorious-twins-9d115`) → Authentication. Enable Email/Password, create an authorized staff account, and copy its UID.
2. Check that the default Cloud Firestore database exists. Keep direct client reads/writes denied; for a dedicated Glorious Twins database, publish the supplied firestore.rules if they are not already deployed. Do not overwrite unrelated project rules.
3. Firebase project settings → Service accounts → Generate new private key. Save it privately outside the project, e.g. Downloads\gt-admin.json. Never share this file or its content.
4. If .env.local does not exist, run `copy .env.example .env.local` and fill the missing browser API key from Project settings → General → Your apps. Confirm all public Firebase variables match the correct project. Do not overwrite an existing working .env.local.
5. From project CMD:
   ```cmd
   npm run setup -- "%USERPROFILE%\Downloads\gt-admin.json" "YOUR_STAFF_UID"
   npm run check -- --probe
   npm run dev
   ```
   Replace the filename and UID with your actual values. You can supply multiple authorized staff UIDs separated by commas. The setup helper validates the key's project ID, encodes the Admin credential locally, preserves the previous environment settings, creates a rate-limit secret if missing, and does not print secrets. The diagnostic checks local settings; --probe makes a read-only Firestore request. No account is created by the helper. The Firebase service account must have the appropriate server permissions.

## What is included

- Public homepage and responsive navigation, direct links to each campus and service category, expandable service lists, service search, enquiries and customer requests without mandatory signup.
- Main Campus, Postgraduate College, affiliated institutions, DLC, other schools, Remita/payment guidance, consultancy and cybercafé services. Transcript options, listed prices and checklists from the supplied business requirements. DLC course materials and nationwide delivery requests.
- Printing, photocopying, scanning, binding and other digital services.
- Affidavit assistance and PTAD I Am Alive pensioner confirmation as default services for a new catalogue. Pricing is by quotation until staff confirms it. If you previously saved a custom catalogue, your records are preserved: open /staff/catalog and add the new service(s) if absent, choosing the approved portal. No migration overwrites existing prices or archives.
- Each approved staff account can manage service prices, descriptions, requirements and visibility, and add new services. Existing quotes remain unchanged after price edits.
- Staff dashboard, status updates, quote acceptance, private guest tracking codes, request-specific application workspaces, copy individual fields, and links to the approved official portals. External university/government forms are not automatically filled or submitted; no official integration was verified.
- Pay arrangements through WhatsApp, separating Glorious Twins assistance/delivery charges from official fees paid through official channels. No Paystack integration or automatic payment verification.
- Optional private Cloudinary document uploads (disabled by default until genuine provider and safety tests).

## Test before launch

1. Run `npm run check -- --probe` and confirm /api/catalog loads.
2. On the homepage, click all four UI campus shortcuts, consultancy, printing, Track request, and the mobile navigation. Search for transcripts or a digital service and open its Details & request page.
3. Submit an invented guest transcript request. Save its private tracking code. Confirm the staff dashboard receives the same details.
4. Sign in as staff. Open an application workspace, confirm mapped portal and fields, save a progress update, and view the status with the tracking code. Do not enter invented details into a real third-party portal.
5. Manage services & prices: add or change a dummy service, refresh the public catalogue and request page, and archive the dummy service. Confirm existing requests/accepted quotes are preserved.
6. Sign out and attempt staff pages: no private records should load.
7. Run `npm run build` before deploying.

Remember that new services use their existing category's general form. The fixed-price estimates are the business's supplied prices, not independently certified official fees. The official links are published destinations and may change; staff should verify the applicable process and applicant authorization. Do not collect passwords, OTPs, payment card data, pension/bank account data or biometrics through the service desk. External forms are completed with the applicant.

## Uploads and deployment safety

The existing Cloudinary API secret was shared earlier. Rotate it before using it, and never embed private keys in the browser or commit .env.local to Git. Test with dummy JPG/PNG/PDF files only. Check private authenticated delivery, authorized download/denial and deletion before enabling `GT_UPLOADS_ENABLED=true`. File signature validation is not malware scanning. Add appropriate scanning, staff handling, retention/deletion procedures and a public privacy notice before accepting real student documents. Do not share full guest tracking codes; they are private access credentials.

For Vercel, set all required variables separately in the hosting project's environment settings, including the exact HTTPS GT_APP_ORIGIN, and redeploy. No private credentials are bundled.

## Known boundaries

This is reconstructed from the previously provided Stage 5 source plus fixes, not a read of your Windows folder, so custom changes you made locally to fonts, images, branding, etc. are not automatically carried over. Keep your original folder. No database migrations, real portal submissions or real payments were performed. Fresh dependency installation requires access to the npm registry.

## Verification

- Complete root-level production build and TypeScript checks passed with Next.js 16.5.3.
- Setup helper and configuration checker passed using an invented key and project settings.
- Firebase Authentication/Firestore emulator tests passed for request creation, both new service mappings, permitted staff changes, unauthorized denial, private request access, archival, optimistic revision checks and quote preservation.
- Browser checks passed at widths 360, 768 and 1280 pixels, including sign-in, the request-specific workspace, progress updates, service creation, public pricing, Main Campus shortcut, Consultancy, Track request, service search, I Am Alive selection and retry after a simulated catalogue outage.
- The production source contains no emulator configuration. The isolated test harness used an emulator connection for browser sign-in. Live Firebase, Cloudinary, official third-party portals and payments have not been exercised. A fresh offline npm ci could not finish because some package tarballs were absent from the local cache; the build used preinstalled matching dependencies. Your Windows npm ci must download the dependencies from the npm registry.
