"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { getSupportInfo } from "@/lib/api/catalogApi";

export default function EmergencyContactButton() {
  const [phone, setPhone] = useState<string | null>(null);
  const pathname = usePathname();

  useEffect(() => {
    getSupportInfo().then((r) => setPhone(r.support_phone)).catch(() => {});
  }, []);

  // The admin console is staff-only; a public helpline button just covers its numbers.
  if (!phone || pathname?.startsWith("/admin")) return null;

  return (
    <a
      href={`tel:${phone}`}
      aria-label={`Emergency and help line: ${phone}`}
      className="fixed bottom-[4.5rem] right-4 z-40 flex h-11 w-11 items-center justify-center gap-2 rounded-full bg-red-600 text-sm font-bold text-white shadow-soft-lg transition-transform duration-150 ease-smooth active:scale-95 sm:w-auto sm:px-4 md:bottom-5 md:right-5"
    >
      <span aria-hidden>🚨</span>
      <span className="hidden sm:inline">Emergency / Help:</span>
      <span className="hidden tabular-nums sm:inline">{phone}</span>
    </a>
  );
}
