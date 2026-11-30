"use client";
import { useOptimistic, useTransition } from "react";
import { togglePublish } from "@/lib/actions/admin";
import { cn } from "@/lib/utils";

export function PublishToggle({ id, published }: { id: string; published: boolean }) {
  const [, start] = useTransition();
  const [on, setOn] = useOptimistic(published);
  return (
    <button
      onClick={() =>
        start(async () => {
          setOn(!on);
          await togglePublish(id, !on);
        })
      }
      className={cn("relative h-6 w-11 rounded-full transition cursor-pointer", on ? "bg-good" : "bg-border")}
      aria-label="toggle publish"
    >
      <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all", on ? "left-5.5" : "left-0.5")} />
    </button>
  );
}
