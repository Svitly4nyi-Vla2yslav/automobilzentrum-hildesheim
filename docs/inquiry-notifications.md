# Notification setup (Firebase + Resend)

The application continues to save every inquiry in Firestore. A second-generation
Cloud Function listens only to newly created `inquiries/{inquiryId}` documents,
after any uploaded photos have been saved and the document has been created.
No change to the client or to public Firestore/Storage rules is needed.
Updates to status, reopening, or deletion do not send a notification.

The recipient is configured server-side; never include customer contact details,
inquiry text, attachments, download URLs or IDs in the outbound email. The message
contains only a fixed inquiry-type label and the link to the authenticated admin.
This integration is implemented but not enabled until the deployment below.

## Activation

1. Create a Resend account and verify an authorized sender domain (prefer a dedicated
   sending subdomain). Configure only the DNS records Resend displays; don't replace
   existing mail MX/SPF records indiscriminately. Create a sending-only API key
   scoped to that domain.
2. On the local machine, install the Functions dependencies with
   `npm --prefix functions ci`. Use supported Node.js 22.
3. Create **functions/.env.automobilzentrum-hildesheim** (gitignored), and set
   INQUIRY_NOTIFY_TO to the approved staff email address and INQUIRY_NOTIFY_FROM
   to the verified Resend sender address. Do not copy these settings into any VITE_
   variable, a public file, or GitHub.
4. Sign in to Firebase CLI with the authorized project account. Store the key
   securely through the CLI prompt:

   ```sh
   firebase functions:secrets:set RESEND_API_KEY --project automobilzentrum-hildesheim
   ```

5. Confirm the Firestore location and function region (currently configured for
   Frankfurt, europe-west3). Review Blaze billing and budget alerts before deployment.
   Deploy only this function, not existing Firestore rules or Storage rules:

   ```sh
   firebase deploy --only functions:notifyNewInquiry --project automobilzentrum-hildesheim
   ```

6. Submit one approved test inquiry via the website. Verify the record in the
   admin, Resend delivery and the email inbox. Mark the inquiry read: no second
   email should be sent. Existing inquiries are not replayed.

Resend's free plan is subject to its quotas and Firebase Blaze has separately
metered resources; neither is a guarantee of zero cost. Configure billing/usage
alerts; consider Firebase App Check and additional abuse controls for the public form.
The implementation caps the function at one instance/concurrent request and
uses a stable Resend idempotency key and bounded retry period for transient
errors. Permanent provider errors are logged without message content or keys.

References: https://firebase.google.com/docs/functions/firestore-events ,
https://firebase.google.com/docs/functions/config-env ,
https://resend.com/features/email-api .
