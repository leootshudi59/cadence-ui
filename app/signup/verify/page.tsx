import type { Metadata } from "next";
import { VerifyForm } from "@/components/auth/verify-form";

export const metadata: Metadata = { title: "Verify your email — Cadence" };

export default function VerifyPage() {
  return <VerifyForm />;
}
