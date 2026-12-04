"use client";

import { createContext, useContext } from "react";
import type { ReactNode } from "react";

export type CoverVariant = "v1" | "v2" | "v3" | "v4" | "v5" | "v6" | "v7" | "v8" | "v9" | "v10" | "v11" | "v12" | "v13" | "v14" | "v15" | "v16" | "v17" | "v18" | "v19" | "v20" | "v21" | "v22" | "v23" | "v24" | "v25" | "v26" | "v27" | "v28" | "v29" | "v30" | "v31" | "v32" | "v33" | "v34" | "v35" | "v36" | "v37" | "v38" | "v39" | "v40" | "v41" | "v42";
const Context = createContext<CoverVariant | null>(null);

export function CoverVariantProvider({ variant, children }: { variant: CoverVariant; children: ReactNode }) {
  return <Context.Provider value={variant}>{children}</Context.Provider>;
}

export function useCoverVariant() { return useContext(Context); }
