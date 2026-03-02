import { useMutation } from "@tanstack/react-query";

import { requestRepurpose } from "./api/repurpose";
import styles from "./App.module.scss";
import { RepurposeForm } from "./components/RepurposeForm";
import { ResultCard } from "./components/ResultCard";
import { useRepurposeStore } from "./stores/useRepurposeStore";
import type { RepurposeRequest } from "./types/repurpose";

const getErrorMessage = (error: unknown): string => {
  if (typeof error === "string") return error;
  if (error instanceof Error) return error.message;
  return "요청 처리에 실패했습니다.";
};

const App = () => {
  const { history, selected, actions } = useRepurposeStore();
  const { addHistory, removeHistory, clearHistory, setSelected } = actions;

  const mutation = useMutation({
    mutationFn: (params: RepurposeRequest) => requestRepurpose(params),
    onSuccess: (output, variables) => {
      addHistory({
        ...variables,
        output
      });
    }
  });

  const handleSubmit = (payload: RepurposeRequest): void => {
    setSelected(payload);
    mutation.mutate(payload);
  };

  return (
    <main className={styles.page}>
      <h1 className={styles.title}>Content Repurposer (Local)</h1>
      <p className={styles.desc}>
        로컬에서 개인용으로 사용하는 콘텐츠 리퍼포징 도구입니다.
      </p>

      <section className={styles.layout}>
        <div className={styles.panel}>
          <h2 className={styles.panelTitle}>입력</h2>
          <RepurposeForm
            initialValue={selected}
            isLoading={mutation.isPending}
            onSubmit={handleSubmit}
          />
          {mutation.error ? (
            <p className={styles.helper}>오류: {getErrorMessage(mutation.error)}</p>
          ) : null}
        </div>

        <div className={styles.panel}>
          <h2 className={styles.panelTitle}>최근 생성 결과</h2>
          <div className={styles.resultNow}>
            {mutation.data || "아직 생성된 결과가 없습니다."}
          </div>
          <p className={styles.helper}>
            API 키는 `.env.local`의 `VITE_GEMINI_API_KEY`에만 저장하세요.
          </p>
        </div>
      </section>

      <section className={styles.panel} style={{ marginTop: 16 }}>
        <h2 className={styles.panelTitle}>히스토리</h2>
        {history.length > 0 ? (
          <>
            <div className={styles.stack}>
              {history.map((item) => (
                <ResultCard key={item.id} item={item} onRemove={removeHistory} />
              ))}
            </div>
            <button
              className={styles.danger}
              type="button"
              onClick={clearHistory}
              style={{ marginTop: 12 }}
            >
              히스토리 전체 삭제
            </button>
          </>
        ) : (
          <p className={styles.helper}>히스토리가 아직 없습니다.</p>
        )}
      </section>
    </main>
  );
};

export default App;
