import styles from "./Information.module.css";

type InformationItem = { title: string; description: string };

type Props = { items: InformationItem[] };

export default function Information({ items }: Props) {
  return <section className={styles.section} aria-labelledby="papillon-information-title">
    <h2 id="papillon-information-title">Information</h2>
    <div className={styles.cards}>{items.map((item, index) => <article className={styles.card} key={`${item.title}-${index}`}>
      <h3>{item.title}</h3><p>{item.description}</p>
    </article>)}</div>
  </section>;
}
