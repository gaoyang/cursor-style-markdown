interface VsCodeWebviewApi<TState = unknown> {
  postMessage(message: unknown): void;
  getState(): TState | undefined;
  setState(state: TState): void;
}

declare function acquireVsCodeApi<TState = unknown>(): VsCodeWebviewApi<TState>;
