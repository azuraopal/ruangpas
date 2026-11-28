"use client";

import {
  ViewTransition,
  addTransitionType,
  startTransition,
  type ReactNode,
} from "react";
import { usePathname, useRouter } from "next/navigation";

export function DirectionalRouteTransition({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <ViewTransition
      enter={{
        "nav-forward": "nav-forward",
        "nav-back": "nav-back",
        default: "none",
      }}
      exit={{
        "nav-forward": "nav-forward",
        "nav-back": "nav-back",
        default: "none",
      }}
      default="none"
    >
      {children}
    </ViewTransition>
  );
}

export function useRuangPasRouter() {
  const router = useRouter();
  const pathname = usePathname();

  const go = (href: string, dir: "nav-forward" | "nav-back" = "nav-forward") => {
    if (href === pathname) return;
    startTransition(() => {
      addTransitionType(dir);
      router.push(href);
    });
  };

  return { pathname, go };
}
