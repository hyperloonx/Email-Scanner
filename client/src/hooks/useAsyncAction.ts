import { useState } from "react";

type AsyncActionState = {
  isLoading: boolean;
  error: string | null;
};

export function useAsyncAction() {
  const [state, setState] = useState<AsyncActionState>({
    isLoading: false,
    error: null,
  });

  async function run<T>(action: () => Promise<T>): Promise<T | null> {
    setState({ isLoading: true, error: null });
    try {
      const result = await action();
      setState({ isLoading: false, error: null });
      return result;
    } catch (error) {
      setState({
        isLoading: false,
        error: error instanceof Error ? error.message : "Unexpected error",
      });
      return null;
    }
  }

  return {
    ...state,
    run,
  };
}
