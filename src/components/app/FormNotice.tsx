import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export function FormNotice({
  tone,
  title,
  children,
}: {
  tone: "warn" | "error";
  title: string;
  children: ReactNode;
}) {
  return (
    <div
      role="status"
      className={cn("app-notice", tone === "warn" ? "app-notice--warn" : "app-notice--error")}
    >
      <p className="app-notice-title">{title}</p>
      <div className="app-notice-body">{children}</div>
    </div>
  );
}
