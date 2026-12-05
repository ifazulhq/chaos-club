import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

type ButtonLinkProps = {
  href: string;
  children: ReactNode;
  variant?: "primary" | "ghost" | "lime";
  size?: "default" | "large";
  icon?: boolean;
  className?: string;
  "aria-label"?: string;
};

export function ButtonLink({
  href,
  children,
  variant = "primary",
  size = "default",
  icon = true,
  className,
  ...rest
}: ButtonLinkProps) {
  return (
    <Link
      href={href}
      className={cn(
        "btn",
        `btn-${variant}`,
        size === "large" && "btn-large",
        className,
      )}
      {...rest}
    >
      <span>{children}</span>
      {icon && (
        <ArrowUpRight
          aria-hidden="true"
          className="btn-icon size-4 transition-transform duration-300"
          strokeWidth={2.2}
        />
      )}
    </Link>
  );
}
