import type { CSSProperties } from "react";

type Placement = {
  id: string;
  /** Percentages of the usable page, from 0 to 100. */
  x: number;
  y: number;
  width: number;
  height?: number;
  rotation?: number;
  zIndex?: number;
};

export type NotebookElement = Placement & (
  | { type: "text"; text: string; fontFamily?: string; fontSize?: number;
      fontWeight?: CSSProperties["fontWeight"]; color?: string;
      textAlign?: CSSProperties["textAlign"]; lineHeight?: number }
  | { type: "image"; src: string; alt: string; objectFit?: "cover" | "contain";
      borderRadius?: number }
);

export type NotebookPage = { id: string; label?: string; elements: NotebookElement[] };
export type ScrollNotebookProps = {
  pages: readonly NotebookPage[];
  label?: string;
  className?: string;
};

