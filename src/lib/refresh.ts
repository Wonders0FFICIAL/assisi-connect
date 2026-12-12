import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useState } from "react";

/** Pull-to-refresh: refetches every active query. */
export function useRefresh() {
  const qc = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try { await qc.invalidateQueries(); } finally { setRefreshing(false); }
  }, [qc]);
  return { refreshing, onRefresh };
}
