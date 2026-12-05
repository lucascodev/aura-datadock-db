type TediousCallback = (error?: Error | null) => void;

export function settleTedious(run: (callback: TediousCallback) => void): Promise<void> {
  return new Promise((resolve, reject) => run((error) => (error ? reject(error) : resolve())));
}
