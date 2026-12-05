/** Where the desktop app of a tool keeps its command line binary, when the app installs it outside the PATH. */
interface CliToolApp {
  /** The Microsoft Store package of the app on Windows, and the folders and file of the binary inside it. */
  readonly windowsPackage?: string;
  readonly windowsBinary?: readonly string[];
  /** The binary inside the app bundle on macOS. */
  readonly macBinary?: string;
}

/** A command line tool that answers a prompt read from its standard input, printing only the answer. */
export interface CliTool {
  readonly label: string;
  readonly command: string;
  readonly args: readonly string[];
  readonly app?: CliToolApp;
}
