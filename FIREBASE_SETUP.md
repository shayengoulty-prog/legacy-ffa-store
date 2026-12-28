# Owner sign-in setup

The site uses Firebase Authentication for owner sign-in and Cloud Firestore for shared store settings. Do not put an account password or Firebase Admin/service-account key in this website.

1. Create a Firebase project and register a Web app.
2. In **Authentication → Sign-in method**, enable **Email/Password**, then create the owner's account.
3. In **Project settings → Your apps**, copy the Web app's `apiKey`, `authDomain`, `projectId`, and `appId` into `firebase-config.js`.
4. In **Authentication → Users**, copy the owner's UID into `ownerUid` in `firebase-config.js`.
5. In **Firestore Database → Rules**, publish `firestore.rules` after replacing `YOUR_FIREBASE_OWNER_UID` with that same UID.
6. In **Authentication → Settings → Authorized domains**, add `shayengoulty-prog.github.io` (and `localhost` for local testing).
7. Publish the updated website files to GitHub Pages.

Firestore allows anyone to read the public storefront, but only the configured Firebase UID can write it. The Firebase Web API key is public client configuration; the Firestore rules are what protect writes. Never share the owner's password.
