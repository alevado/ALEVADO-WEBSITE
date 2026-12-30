# Alevado Consulting

The [public site](https://alevado-website.web.app) and [administrator workspace](https://alevado-website.web.app/admin) use Firebase Hosting, Google sign-in and Cloud Firestore.

## Enquiries

Choose **Join a course** or **Discuss a project** to submit a request. The site displays a reference after Firestore acknowledges the write. The project form accepts a PDF of up to 750 KiB. A batched write keeps that document separate from the inbox and commits it together with the project record. Treat all uploaded documents as untrusted.

Open **Inbox** after signing in with an authorised Google account. Select a row to review the supplied details, download the optional brief, change the stage, assign a colleague or set a follow-up date. The live list shows incoming requests and status changes. Only approved administrators can read requests. Delete an enquiry from its detail view to remove the linked attachment as well.

**Settings → Appearance** and the other content sections use private drafts. Preview before publishing. Publication updates the public Firestore document. Colours update for connected visitors, and copy updates on page reload. The offline preview and loopback editor are separate design tools and cannot receive live submissions.

## Workspace

Use **Dashboard** for new requests and due dates. **Analytics** compares 7, 30 or 90 days with the previous period. Conversions are enquiries received in that period whose current stage is Enrolled, Completed or Won. The ring counts records moved past New. The inbox subscribes to the latest 200 requests first. Use **Load 200 older records** when shown to extend the data used for search, analytics and exports. Reports reflect the loaded records and the administrator’s local time zone. Activity shows the most recent state of each record.

Use **Courses** and **Projects** to move requests through stages. **Team** is a directory. Adding a name never grants sign-in access. **Invoices** tracks manually entered amounts in INR. It does not process payments. **Schedule** combines events with open follow-ups and outstanding invoices. Use Ctrl+K or Cmd+K to search.

**Settings** includes module details, labels, section order and visibility, up to twelve extra sections, and video selection from the bundled library. The contact section stays available. Saving or publishing checks for another administrator’s intervening changes. History can restore a previously published version into a draft.

## Rebuild and deploy

Use Node.js 24.12 or newer, npm and Firebase CLI. Keep the project on Spark. Run the following from the repository root.

1. Install packages with `npm ci --prefix motion`. The separate local editor uses `npm ci --prefix editor`.
2. Create a local `firebasecred.txt` with the Firebase web app configuration snippet and `admins.local.json` with a JSON array of approved Google account email addresses. Do not commit either file. Service account keys are unnecessary.
3. Run `node motion/cloud/build.cjs`. This builds the static assets and renders the private rule allowlist in `firebase-generated`. Only the site subdirectory is public.
4. Sign in with `firebase login` and confirm the target project. Verify Google sign-in is enabled, the default Firestore database is provisioned and the project has no billing account attached.
5. Run `firebase deploy --only "firestore:rules,hosting" --project alevado-website`. Test both forms and the administrator workspace. Repeat the production build after changing the local allowlist.

## Test locally

Use Java 25 for the current Firebase emulators. Build with `node motion/cloud/build.cjs --emulate`, start `firebase emulators:start --config firebase.emulator.json --project demo-alevado`, then visit http://127.0.0.1:5052/admin. Select the mock Google account admin@example.com. Run the permission checks with `npm ci --prefix tests` followed by `node tests/security-test.cjs`. Rebuild for production before deploying. Never deploy emulator outputs.

## Costs and limits

The deployment uses no Cloud Functions, App Hosting, phone authentication or Cloud Storage. Monitor Hosting transfer and Firestore quotas in the Firebase console. A long visit that loads every 1080p clip transfers about 69 MB before browser caching. Spark can limit availability when quotas are exhausted. The public create rules validate each request but do not provide per-visitor rate limiting.

