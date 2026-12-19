import { initializeApp as initAdmin, cert, deleteApp as deleteAdmin } from "firebase-admin/app";
import { getAuth as getAdminAuth } from "firebase-admin/auth";
import { initializeApp, deleteApp } from "firebase/app";
import { getAuth, signInWithEmailAndPassword, signOut } from "firebase/auth";

let admin, client, phase="configuration", passed=false;
try {
  const email=(process.env.GT_RESET_EMAIL||"").trim();
  const password=process.env.GT_RESET_PASSWORD;
  if(!email||!password) throw new Error("Missing email or password");
  const account=JSON.parse(Buffer.from(process.env.FIREBASE_SERVICE_ACCOUNT_BASE64||"","base64").toString());
  const project=process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  if(project!=="glorious-twins-9d115"||account.project_id!==project) throw new Error("Firebase project mismatch");
  if(!process.env.NEXT_PUBLIC_FIREBASE_API_KEY||!process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN||!process.env.NEXT_PUBLIC_FIREBASE_APP_ID) throw new Error("Firebase browser config missing");
  admin=initAdmin({credential:cert(account),projectId:project},"gt-verify-admin");
  const auth=getAdminAuth(admin);
  phase="staff authorization";
  const user=await auth.getUserByEmail(email);
  if(user.disabled) throw new Error("Firebase account disabled");
  const staff=(process.env.GT_STAFF_UIDS||"").split(",").map(s=>s.trim()).filter(Boolean);
  if(!staff.includes(user.uid)) throw new Error("Account UID is not authorized in GT_STAFF_UIDS");
  console.log("OK      Existing Firebase staff account and authorized UID");
  if(process.env.GT_RESET_MODE==="reset"){
    phase="password update";
    if(password.length<12)throw new Error("Use at least 12 characters");
    await auth.updateUser(user.uid,{password});
    console.log("OK      Manual password update");
  }
  phase="browser credential sign-in";
  client=initializeApp({apiKey:process.env.NEXT_PUBLIC_FIREBASE_API_KEY,authDomain:process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,projectId:project,appId:process.env.NEXT_PUBLIC_FIREBASE_APP_ID},"gt-verify-client");
  const clientAuth=getAuth(client);
  const signed=await signInWithEmailAndPassword(clientAuth,email,password);
  const decoded=await auth.verifyIdToken(await signed.user.getIdToken(),true);
  if(decoded.uid!==user.uid||signed.user.uid!==user.uid)throw new Error("User or token mismatch");
  console.log("OK      Firebase email/password sign-in using your website's API key");
  console.log("OK      Token verified for the authorized staff UID");
  await signOut(clientAuth);
  passed=true;
} catch(error) {
  const code=String(error?.code||"");
  const allowedErrors=["Firebase project mismatch","Firebase browser config missing","Missing email or password","Firebase account disabled","Account UID is not authorized in GT_STAFF_UIDS","Use at least 12 characters","User or token mismatch"];
  const message=/^[a-zA-Z0-9_/.-]{1,80}$/.test(code)?code:allowedErrors.includes(error?.message)?error.message:"Unknown error";
  console.error("FAILED  "+phase+": "+message);
  console.error("No password, key or token printed. Share only the FAILED line.");
} finally {
  if(client) await deleteApp(client);
  if(admin) await deleteAdmin(admin);
  if(!passed)process.exitCode=1;
}
