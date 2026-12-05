/** A command line tool that answers a prompt read from its standard input, printing only the answer. */
export interface CliTool {
  readonly label: string;
  readonly command: string;
  readonly args: readonly string[];
}
