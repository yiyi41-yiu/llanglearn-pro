"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function SpeakingPage() {
  const router = useRouter();
  useEffect(() => { router.replace("/learn/conversation"); }, [router]);
  return null;
}
