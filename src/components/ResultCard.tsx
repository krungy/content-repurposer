import type { RepurposeHistoryItem } from "../types/repurpose";
import styles from "./ResultCard.module.scss";

interface ResultCardProps {
  item: RepurposeHistoryItem;
  onRemove?: (id: string) => void;
}

const channelLabel: Record<RepurposeHistoryItem["channel"], string> = {
  x: "X",
  linkedin: "LinkedIn",
  blog: "Blog"
};

export const ResultCard = ({ item, onRemove }: ResultCardProps) => {
  const handleCopy = async () => {
    await navigator.clipboard.writeText(item.output);
  };

  return (
    <article className={styles.card}>
      <header className={styles.header}>
        <h3 className={styles.title}>{channelLabel[item.channel]} 결과</h3>
        <button className={styles.button} type="button" onClick={handleCopy}>
          복사
        </button>
      </header>

      <p className={styles.content}>{item.output}</p>

      <div className={styles.meta}>
        <span>{new Date(item.createdAt).toLocaleString("ko-KR")}</span>
        <span>·</span>
        <span>{item.tone}</span>
        {onRemove ? (
          <>
            <span>·</span>
            <button
              className={styles.button}
              type="button"
              onClick={() => onRemove(item.id)}
            >
              삭제
            </button>
          </>
        ) : null}
      </div>
    </article>
  );
};
