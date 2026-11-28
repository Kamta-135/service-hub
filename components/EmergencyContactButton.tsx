"use client";

import { useEffect, useState } from "react";
import { getSupportInfo } from "@/lib/api/catalogApi";

export default function EmergencyContactButton() {
  const [phone, setPhone] = useState<string | null>(null);

  useEffect(() => {
    getSupportInfo().then((r) => setPhone(r.support_phone)).catch(() => {});
  }, []);

  if (!phone) return null;

  return (
    <a
      href={`tel:${phone}`}
      className="fixed bottom-5 right-5 z-40 flex min-h-11 items-center gap-2 rounded-full bg-red-600 px-4 py-3 text-sm font-bold text-white shadow-soft-lg transition-transform duration-150 ease-smooth active:scale-95"
    >
      🚨 Emergency / Help: {phone}
    </a>
  );
}
