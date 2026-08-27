"use client";

import { usePathname } from "next/navigation";

export default function BookTemplate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <div className="book-route-transition" key={pathname}>
      {children}
    </div>
  );
}
