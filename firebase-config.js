export const firebaseConfig = {
  apiKey: "YOUR_FIREBASE_WEB_API_KEY",
  authDomain: "YOUR_FIREBASE_PROJECT.firebaseapp.com",
  projectId: "YOUR_FIREBASE_PROJECT_ID",
  appId: "YOUR_FIREBASE_WEB_APP_ID"
};

export const ownerUid = "YOUR_FIREBASE_OWNER_UID";

export const firebaseConfigured = Object.values(firebaseConfig).every(value =>
  value && !value.startsWith("YOUR_")
) && ownerUid && !ownerUid.startsWith("YOUR_");
