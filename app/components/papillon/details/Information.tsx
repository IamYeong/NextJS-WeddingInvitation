import { Fragment } from "react";
import styles from "./Information.module.css";

type InformationLine = string | { label: string; value: string };
type InformationItem = { title: string; paragraphs: InformationLine[][] };

type Props = { items: InformationItem[]; title?: string };

export default function Information({ items, title = "Information" }: Props) {
  return <section className={styles.section} aria-labelledby="papillon-information-title">
    <h2 id="papillon-information-title">{title}</h2>
    <div className={styles.cards}>{items.map((item, index) => <article className={styles.card} key={`${item.title}-${index}`}>
      <h3>{item.title}</h3><div className={styles.description}>{item.paragraphs.map((paragraph, paragraphIndex) => <Fragment key={paragraphIndex}>
        {paragraphIndex > 0 && <span className={styles.paragraphBreak} aria-hidden="true" />}
        {paragraph.map((line, lineIndex) => <Fragment key={lineIndex}>
          {lineIndex > 0 && <br />}
          <span className={styles.line}>{typeof line === "string" ? line : <><strong>{line.label}</strong>{` ${line.value}`}</>}</span>
        </Fragment>)}
      </Fragment>)}</div>
    </article>)}</div>
  </section>;
}
