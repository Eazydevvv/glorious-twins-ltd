"use client";
import { useEffect, useState } from "react";
import { onAuthStateChanged, type User } from "firebase/auth";
import { getStaffAuth } from "./staff-auth";
export function useStaffSession() {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [error, setError] = useState("");
  useEffect(() => {
    try {
      return onAuthStateChanged(getStaffAuth(), setUser);
    } catch {
      setError("Staff sign-in is unavailable. Check Firebase configuration.");
      setUser(null);
    }
  }, []);
  return { user, error };
}
