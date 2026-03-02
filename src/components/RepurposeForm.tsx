import { useEffect } from "react";
import { useForm } from "react-hook-form";

import type { RepurposeRequest } from "../types/repurpose";
import styles from "./RepurposeForm.module.scss";

interface RepurposeFormProps {
  initialValue: RepurposeRequest;
  isLoading: boolean;
  onSubmit: (value: RepurposeRequest) => void;
}

export const RepurposeForm = ({
  initialValue,
  isLoading,
  onSubmit
}: RepurposeFormProps) => {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors }
  } = useForm<RepurposeRequest>({
    defaultValues: initialValue
  });

  useEffect(() => {
    reset(initialValue);
  }, [initialValue, reset]);

  return (
    <form className={styles.form} onSubmit={handleSubmit(onSubmit)}>
      <label className={styles.label} htmlFor="sourceUrl">
        원문 URL
      </label>
      <input
        id="sourceUrl"
        type="url"
        className={styles.textarea}
        placeholder="https://example.com/article"
        {...register("sourceUrl", {
          required: "URL을 입력해주세요.",
          pattern: {
            value: /^https?:\/\/.+/i,
            message: "http(s):// 로 시작하는 URL을 입력해주세요."
          }
        })}
      />
      {errors.sourceUrl ? (
        <p className={styles.error}>{errors.sourceUrl.message}</p>
      ) : null}

      <div className={styles.row}>
        <div>
          <label className={styles.label} htmlFor="channel">
            채널
          </label>
          <select id="channel" className={styles.select} {...register("channel")}>
            <option value="x">X</option>
            <option value="linkedin">LinkedIn</option>
            <option value="blog">Blog</option>
          </select>
        </div>

        <div>
          <label className={styles.label} htmlFor="tone">
            톤
          </label>
          <select id="tone" className={styles.select} {...register("tone")}>
            <option value="friendly">Friendly</option>
            <option value="professional">Professional</option>
            <option value="casual">Casual</option>
          </select>
        </div>
      </div>

      <button className={styles.button} type="submit" disabled={isLoading}>
        {isLoading ? "생성 중..." : "리퍼포징 생성"}
      </button>
    </form>
  );
};
