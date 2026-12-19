"use client";
import { useEffect, useState } from "react";
import { readResponse } from "./desk-client";
import type { CatalogState } from "./catalog-model";
export function useCatalog() {
  const [catalog, setCatalog] = useState<CatalogState | null>(null);
  const [uploadsEnabled,setUploadsEnabled]=useState(false);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  function retry() { setError(""); setCatalog(null); setAttempt((n) => n + 1); }
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/catalog", { cache: "no-store", signal: controller.signal })
      .then((r) => readResponse<{ catalog: CatalogState; uploadsEnabled?:boolean }>(r))
      .then((r) => {
        if (!controller.signal.aborted) {setCatalog(r.catalog);setUploadsEnabled(r.uploadsEnabled===true);}
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setError(
            "The live service catalogue is unavailable. Please reload or contact Glorious Twins.",
          );
      });
    return () => controller.abort();
  }, [attempt]);
  return { catalog, error, retry, uploadsEnabled };
}
