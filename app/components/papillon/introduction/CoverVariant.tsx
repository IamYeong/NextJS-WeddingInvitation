"use client";

import { createContext, useContext } from "react";
import type { ReactNode } from "react";

export type CoverVariant = "v1" | "v2" | "v3" | "v4";
const Context = createContext<CoverVariant | null>(null);

export function CoverVariantProvider({ variant, children }: { variant: CoverVariant; children: ReactNode }) {
  return <Context.Provider value={variant}>{children}</Context.Provider>;
}

export function useCoverVariant() { return useContext(Context); }
