// Future in-browser runner (JAVA_COURSE_SPEC.md §6.7). STUB ONLY.
//
// Nothing uses this yet. predict and tryit blocks may carry a `program` field
// so they can run here later without rewriting content. Do not add an
// execution service until student numbers justify the cost.

export interface RunResult {
  stdout: string;
  stderr: string;
  exitCode: number;
  timeMs: number;
}

export interface CodeRunner {
  run(source: string, stdin?: string): Promise<RunResult>;
}

export class NoopRunner implements CodeRunner {
  async run(): Promise<RunResult> {
    return {
      stdout: "",
      stderr: "Running code in the browser isn't available yet. Use JShell or your IDE.",
      exitCode: 1,
      timeMs: 0,
    };
  }
}
