"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";

/**
 * Shows `placeholder` until it is within a short scroll of the screen, then `children`: an example
 * whose library is large loads it only for a reader who gets there.
 */
export function WhenVisible({
  placeholder,
  children,
}: {
  placeholder: ReactNode;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (!ref.current) return;
    if (typeof IntersectionObserver === "undefined") {
      setNear(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        setNear(true);
        observer.disconnect();
      },
      { rootMargin: "400px" },
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={ref} style={{ inlineSize: "100%" }}>
      {near ? children : placeholder}
    </div>
  );
}
