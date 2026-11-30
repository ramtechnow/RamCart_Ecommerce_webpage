import { User as FirebaseUser } from "firebase/auth";
import { UserState, STAFF_ROLES, UserRole } from "../../../store/slices/authSlice";
import { BACKEND_URL } from "../../../config";
import { setMemoryToken } from "../../../Utils/tokenCache";

// Fetch or create user profile in MongoDB via Express backend
export const syncUserProfile = async (firebaseUser: FirebaseUser, customName?: string): Promise<UserState> => {
  const payload = {
    email: firebaseUser.email,
    uid: firebaseUser.uid,
    name: customName || firebaseUser.displayName || firebaseUser.email?.split("@")[0] || "Customer",
    phone: firebaseUser.phoneNumber || undefined,
  };

  const response = await fetch(`${BACKEND_URL}/auth/firebase-sync`, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error("Failed to sync user profile with backend database");
  }

  const result = await response.json();
  if (!result.success) {
    throw new Error(result.errors || "Failed to sync user profile");
  }

  // Store JWT in secure in-memory cache (HttpOnly cookie is also set by backend)
  if (result.token) {
    setMemoryToken(result.token);
  }

  const backendRole = result.user?.role;
  let resolvedRole: UserRole = "customer";
  if (firebaseUser.email?.toLowerCase() === "bvhss20@gmail.com" || result.user?.isAdmin) {
    resolvedRole = "admin";
  } else if (STAFF_ROLES.includes(backendRole)) {
    resolvedRole = backendRole;
  }

  return {
    uid: firebaseUser.uid,
    email: result.user.email || firebaseUser.email || null,
    name: result.user.name || payload.name,
    role: resolvedRole,
    emailVerified: firebaseUser.emailVerified,
  };
};
