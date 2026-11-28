import { memo, type CSSProperties } from "react";
import type { NotebookPage } from "./notebook-types";
import styles from "./ScrollNotebook.module.css";

const PageContent = memo(function PageContent({ page }: { page?: NotebookPage }) {
  return <div className={styles.content}>{page?.elements.map((element) => {
    const position: CSSProperties = {
      left: `${element.x}%`, top: `${element.y}%`, width: `${element.width}%`,
      height: element.height === undefined ? undefined : `${element.height}%`,
      transform: `rotate(${element.rotation ?? 0}deg)`, zIndex: element.zIndex,
    };
    return element.type === "text" ? (
      <div key={element.id} className={styles.text} style={{ ...position,
        fontFamily: element.fontFamily, fontSize: `${(element.fontSize ?? 24) / 7.36}cqw`,
        fontWeight: element.fontWeight, color: element.color,
        textAlign: element.textAlign, lineHeight: element.lineHeight ?? 1.6,
      }}>{element.text}</div>
    ) : (
      // Dynamic collage images intentionally retain percentage-based geometry.
      // eslint-disable-next-line @next/next/no-img-element
      <img key={element.id} className={styles.image} src={element.src} alt={element.alt}
        draggable={false} style={{ ...position, objectFit: element.objectFit ?? "cover",
          borderRadius: element.borderRadius }} />
    );
  })}</div>;
});

export default PageContent;
