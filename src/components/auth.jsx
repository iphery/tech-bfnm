"use client";

import React, { useState, useEffect, ReactNode } from "react";

import { API_URL } from "@/utils/constant";
import axios from "axios";
import SignIn from "@/app/(auth)/signin/page";
import { auth } from "@/app/firebase-config";
import { onAuthStateChanged } from "firebase/auth";

export default function UserAuth({ children }) {
  const [isLogin, setLogin] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user == null) {
        setLogin(false);
        return;
      }

      setLogin(true);

      // Pastikan localStorage "info" selalu sinkron dengan akun Firebase yang sedang login
      try {
        const infoRaw = localStorage.getItem("info");
        const parsed = infoRaw ? JSON.parse(infoRaw) : null;
        const storedUid = Array.isArray(parsed) ? parsed[0]?.Uid : parsed?.Uid;
        if (!storedUid || storedUid !== user.uid) {
          const res = await axios.post("/api/fetchuser", {
            uid: user.uid,
            email: user.email || "",
          });
          if (res.status === 200 && res.data?.data?.length > 0) {
            localStorage.setItem("info", JSON.stringify(res.data.data));
          }
        }
      } catch (err) {
        console.error("Sync user info error:", err);
      }
    });

    return () => unsubscribe();
  }, []);

  if (!isLogin) {
    return <SignIn></SignIn>;
  } else {
    return <div>{children}</div>;
  }
}
