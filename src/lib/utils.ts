import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import type { Action } from "svelte/action";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Type helper for element refs in shadcn-svelte
export type WithElementRef<T, E extends HTMLElement = HTMLElement> = T & {
  ref?: E | null;
};

// Type for Svelte actions
export type SvelteAction<E extends HTMLElement = HTMLElement, P = undefined> = Action<E, P>;

// Type utilities for shadcn-svelte components
// Removes 'children' property from a type
export type WithoutChildren<T> = T extends { children?: unknown }
  ? Omit<T, "children">
  : T;

// Removes both 'children' and 'child' properties from a type
export type WithoutChildrenOrChild<T> = T extends { children?: unknown; child?: unknown }
  ? Omit<T, "children" | "child">
  : T extends { children?: unknown }
    ? Omit<T, "children">
    : T extends { child?: unknown }
      ? Omit<T, "child">
      : T;

// Removes 'child' property from a type (for components using snippets)
export type WithoutChild<T> = T extends { child?: unknown }
  ? Omit<T, "child">
  : T;
