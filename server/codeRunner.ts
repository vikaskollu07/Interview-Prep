import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { stripTypeScriptTypes } from "node:module";
import { CODING_PROBLEMS, type CodeLanguage, type CodingProblem } from "../shared/codingProblems.ts";
import { evaluateJavaCode } from "./gemini.ts";

export interface ServerTestCase {
  args: unknown[];
  expected: unknown;
  isSample: boolean;
  displayInput: string;
}

export interface ExecutionTestResult {
  index: number;
  isSample: boolean;
  input: string;
  expected: string;
  actual: string;
  stdout: string;
  passed: boolean;
  error?: string;
}

export interface CodeExecutionResponse {
  status: "Accepted" | "Wrong Answer" | "Runtime Error" | "Compile Error" | "Time Limit Exceeded";
  language: CodeLanguage;
  mode: "run" | "submit";
  passedCount: number;
  totalCount: number;
  runtimeMs: number;
  compileError?: string;
  judgeMode: "native" | "ai-sandbox";
  results: ExecutionTestResult[];
}

const TEST_SUITE_BY_PROBLEM: Record<string, ServerTestCase[]> = {
  "two-sum": [
    { args: [[2, 7, 11, 15], 9], expected: [0, 1], isSample: true, displayInput: "nums = [2, 7, 11, 15], target = 9" },
    { args: [[3, 2, 4], 6], expected: [1, 2], isSample: true, displayInput: "nums = [3, 2, 4], target = 6" },
    { args: [[3, 3], 6], expected: [0, 1], isSample: true, displayInput: "nums = [3, 3], target = 6" },
    { args: [[-1, -2, -3, -4, -5], -8], expected: [2, 4], isSample: false, displayInput: "nums = [-1, -2, -3, -4, -5], target = -8" },
    { args: [[0, 4, 3, 0], 0], expected: [0, 3], isSample: false, displayInput: "nums = [0, 4, 3, 0], target = 0" },
    { args: [[1, 5, 8, 12, 19], 20], expected: [2, 3], isSample: false, displayInput: "nums = [1, 5, 8, 12, 19], target = 20" },
  ],
  "valid-parentheses": [
    { args: ["()"], expected: true, isSample: true, displayInput: 's = "()"' },
    { args: ["()[]{}"], expected: true, isSample: true, displayInput: 's = "()[]{}"' },
    { args: ["(]"], expected: false, isSample: true, displayInput: 's = "(]"' },
    { args: ["([{}])"], expected: true, isSample: false, displayInput: 's = "([{}])"' },
    { args: ["([)]"], expected: false, isSample: false, displayInput: 's = "([)]"' },
    { args: ["((("], expected: false, isSample: false, displayInput: 's = "((("' },
    { args: ["]"], expected: false, isSample: false, displayInput: 's = "]"' },
  ],
  "best-time-stock": [
    { args: [[7, 1, 5, 3, 6, 4]], expected: 5, isSample: true, displayInput: "prices = [7, 1, 5, 3, 6, 4]" },
    { args: [[7, 6, 4, 3, 1]], expected: 0, isSample: true, displayInput: "prices = [7, 6, 4, 3, 1]" },
    { args: [[2, 4, 1]], expected: 2, isSample: false, displayInput: "prices = [2, 4, 1]" },
    { args: [[1]], expected: 0, isSample: false, displayInput: "prices = [1]" },
    { args: [[3, 8, 2, 10, 1]], expected: 8, isSample: false, displayInput: "prices = [3, 8, 2, 10, 1]" },
  ],
  "valid-anagram": [
    { args: ["anagram", "nagaram"], expected: true, isSample: true, displayInput: 's = "anagram", t = "nagaram"' },
    { args: ["rat", "car"], expected: false, isSample: true, displayInput: 's = "rat", t = "car"' },
    { args: ["a", "ab"], expected: false, isSample: false, displayInput: 's = "a", t = "ab"' },
    { args: ["aacc", "ccac"], expected: false, isSample: false, displayInput: 's = "aacc", t = "ccac"' },
    { args: ["listen", "silent"], expected: true, isSample: false, displayInput: 's = "listen", t = "silent"' },
  ],
  "binary-search": [
    { args: [[-1, 0, 3, 5, 9, 12], 9], expected: 4, isSample: true, displayInput: "nums = [-1, 0, 3, 5, 9, 12], target = 9" },
    { args: [[-1, 0, 3, 5, 9, 12], 2], expected: -1, isSample: true, displayInput: "nums = [-1, 0, 3, 5, 9, 12], target = 2" },
    { args: [[5], 5], expected: 0, isSample: false, displayInput: "nums = [5], target = 5" },
    { args: [[5], -5], expected: -1, isSample: false, displayInput: "nums = [5], target = -5" },
    { args: [[1, 3, 5, 7, 9, 11], 1], expected: 0, isSample: false, displayInput: "nums = [1, 3, 5, 7, 9, 11], target = 1" },
  ],
  "max-subarray": [
    { args: [[-2, 1, -3, 4, -1, 2, 1, -5, 4]], expected: 6, isSample: true, displayInput: "nums = [-2, 1, -3, 4, -1, 2, 1, -5, 4]" },
    { args: [[1]], expected: 1, isSample: true, displayInput: "nums = [1]" },
    { args: [[5, 4, -1, 7, 8]], expected: 23, isSample: true, displayInput: "nums = [5, 4, -1, 7, 8]" },
    { args: [[-3, -2, -5, -1]], expected: -1, isSample: false, displayInput: "nums = [-3, -2, -5, -1]" },
    { args: [[8, -19, 5, -4, 20]], expected: 21, isSample: false, displayInput: "nums = [8, -19, 5, -4, 20]" },
  ],
  "longest-substring": [
    { args: ["abcabcbb"], expected: 3, isSample: true, displayInput: 's = "abcabcbb"' },
    { args: ["bbbbb"], expected: 1, isSample: true, displayInput: 's = "bbbbb"' },
    { args: ["pwwkew"], expected: 3, isSample: true, displayInput: 's = "pwwkew"' },
    { args: [""], expected: 0, isSample: false, displayInput: 's = ""' },
    { args: ["dvdf"], expected: 3, isSample: false, displayInput: 's = "dvdf"' },
    { args: ["abba"], expected: 2, isSample: false, displayInput: 's = "abba"' },
  ],
  "coin-change": [
    { args: [[1, 2, 5], 11], expected: 3, isSample: true, displayInput: "coins = [1, 2, 5], amount = 11" },
    { args: [[2], 3], expected: -1, isSample: true, displayInput: "coins = [2], amount = 3" },
    { args: [[1], 0], expected: 0, isSample: true, displayInput: "coins = [1], amount = 0" },
    { args: [[1, 3, 4], 6], expected: 2, isSample: false, displayInput: "coins = [1, 3, 4], amount = 6" },
    { args: [[186, 419, 83, 408], 6249], expected: 20, isSample: false, displayInput: "coins = [186, 419, 83, 408], amount = 6249" },
  ],
};

const RESULT_MARKER = "__PREPAI_RESULT__:";
const EXEC_TIMEOUT_MS = 3500;
const MAX_OUTPUT_BYTES = 64 * 1024;

function isTestAnswerCorrect(problemId: string, args: unknown[], expected: unknown, actual: unknown): boolean {
  if (problemId === "two-sum") {
    if (!Array.isArray(actual) || actual.length !== 2) return false;
    const [i, j] = actual;
    const nums = args[0] as number[];
    const target = args[1] as number;
    return (
      Number.isInteger(i) &&
      Number.isInteger(j) &&
      i !== j &&
      i >= 0 &&
      j >= 0 &&
      i < nums.length &&
      j < nums.length &&
      nums[i] + nums[j] === target
    );
  }
  return JSON.stringify(actual) === JSON.stringify(expected);
}

function formatValue(val: unknown): string {
  if (val === undefined) return "undefined";
  try {
    return JSON.stringify(val);
  } catch {
    return String(val);
  }
}

function spawnSandboxed(
  command: string,
  args: string[],
  cwd: string
): Promise<{ stdout: string; stderr: string; exitCode: number | null; timedOut: boolean }> {
  return new Promise((resolve) => {
    const child = spawn(command, args, {
      cwd,
      shell: false,
      env: {},
    });

    let stdout = "";
    let stderr = "";
    let timedOut = false;

    const timer = setTimeout(() => {
      timedOut = true;
      child.kill("SIGKILL");
    }, EXEC_TIMEOUT_MS);

    child.stdout.on("data", (chunk: Buffer) => {
      if (stdout.length < MAX_OUTPUT_BYTES) {
        stdout += chunk.toString("utf8");
      }
    });

    child.stderr.on("data", (chunk: Buffer) => {
      if (stderr.length < MAX_OUTPUT_BYTES) {
        stderr += chunk.toString("utf8");
      }
    });

    child.on("close", (code) => {
      clearTimeout(timer);
      resolve({ stdout, stderr, exitCode: code, timedOut });
    });

    child.on("error", (err) => {
      clearTimeout(timer);
      resolve({ stdout, stderr: err.message, exitCode: 1, timedOut: false });
    });
  });
}

async function runPythonTests(
  problem: CodingProblem,
  code: string,
  tests: ServerTestCase[]
): Promise<CodeExecutionResponse> {
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "prepai-py-"));
  try {
    const scriptPath = path.resolve(tempDir, "runner.py");
    const payloadPath = path.resolve(tempDir, "payload.json");
    if (!scriptPath.startsWith(tempDir + path.sep) || !payloadPath.startsWith(tempDir + path.sep)) {
      throw new Error("Invalid execution path.");
    }

    const payloadJson = JSON.stringify({
      fnName: problem.functionName,
      problemId: problem.id,
      code,
      tests: tests.map((t, idx) => ({ index: idx, args: t.args, expected: t.expected })),
    });

    const pythonRunner = `
import ast, copy, io, json, time
from contextlib import redirect_stdout

BLOCKED_MODULES = {"os", "subprocess", "socket", "shutil", "ctypes", "urllib", "http", "pathlib", "importlib", "pty", "fcntl", "signal"}

with open("payload.json", "r", encoding="utf-8") as f:
    PAYLOAD = json.load(f)

USER_CODE = PAYLOAD["code"]
FN_NAME = PAYLOAD["fnName"]
PROBLEM_ID = PAYLOAD["problemId"]

def check_safety(source):
    tree = ast.parse(source, filename="solution.py")
    for node in ast.walk(tree):
        if isinstance(node, ast.Import):
            for alias in node.names:
                root = alias.name.split(".")[0]
                if root in BLOCKED_MODULES:
                    raise ImportError(f"Module '{root}' is disabled in the sandbox.")
        elif isinstance(node, ast.ImportFrom) and node.module:
            root = node.module.split(".")[0]
            if root in BLOCKED_MODULES:
                raise ImportError(f"Module '{root}' is disabled in the sandbox.")

def check_correct(problem_id, args, expected, actual):
    if problem_id == "two-sum":
        if not isinstance(actual, list) or len(actual) != 2:
            return False
        i, j = actual[0], actual[1]
        nums, target = args[0], args[1]
        return (
            isinstance(i, int) and not isinstance(i, bool)
            and isinstance(j, int) and not isinstance(j, bool)
            and i != j and 0 <= i < len(nums) and 0 <= j < len(nums)
            and nums[i] + nums[j] == target
        )
    return actual == expected

def main():
    ns = {}
    try:
        check_safety(USER_CODE)
        compiled = compile(USER_CODE, "solution.py", "exec")
        exec(compiled, ns)
    except SyntaxError as e:
        print("${RESULT_MARKER}" + json.dumps({"compileError": f"SyntaxError (line {e.lineno}): {e.msg}", "results": [], "runtimeMs": 0}))
        return
    except Exception as e:
        print("${RESULT_MARKER}" + json.dumps({"compileError": f"{type(e).__name__}: {e}", "results": [], "runtimeMs": 0}))
        return

    fn = ns.get(FN_NAME)
    if fn is None and "Solution" in ns and callable(ns["Solution"]):
        try:
            sol = ns["Solution"]()
            fn = getattr(sol, FN_NAME, None)
        except Exception:
            fn = None

    if not callable(fn):
        print("${RESULT_MARKER}" + json.dumps({"compileError": f"Function '{FN_NAME}' was not found. Keep the starter function signature.", "results": [], "runtimeMs": 0}))
        return

    results = []
    start = time.perf_counter()
    for t in PAYLOAD["tests"]:
        buf = io.StringIO()
        try:
            args_copy = copy.deepcopy(t["args"])
            with redirect_stdout(buf):
                actual = fn(*args_copy)
            passed = check_correct(PROBLEM_ID, t["args"], t["expected"], actual)
            results.append({
                "index": t["index"],
                "passed": bool(passed),
                "actual": "null" if actual is None else json.dumps(actual),
                "stdout": buf.getvalue()[:2000],
            })
        except Exception as e:
            results.append({
                "index": t["index"],
                "passed": False,
                "actual": "error",
                "stdout": buf.getvalue()[:2000],
                "error": f"{type(e).__name__}: {e}",
            })
    runtime_ms = max(1, int((time.perf_counter() - start) * 1000))
    print("${RESULT_MARKER}" + json.dumps({"results": results, "runtimeMs": runtime_ms}))

main()
`;

    await fs.writeFile(payloadPath, payloadJson, "utf8");
    await fs.writeFile(scriptPath, pythonRunner, "utf8");
    const run = await spawnSandboxed("python3", [scriptPath], tempDir);
    return parseSubprocessResult(problem, "python", tests, run);
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true }).catch(() => {});
  }
}

async function runNodeTests(
  problem: CodingProblem,
  language: "javascript" | "typescript",
  code: string,
  tests: ServerTestCase[]
): Promise<CodeExecutionResponse> {
  let executableCode = code;
  if (language === "typescript") {
    try {
      executableCode = stripTypeScriptTypes(code, { mode: "strip" });
    } catch (err) {
      return {
        status: "Compile Error",
        language,
        mode: tests.every((t) => t.isSample) ? "run" : "submit",
        passedCount: 0,
        totalCount: tests.length,
        runtimeMs: 0,
        compileError: err instanceof Error ? err.message : "TypeScript syntax error",
        judgeMode: "native",
        results: [],
      };
    }
  }

  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "prepai-js-"));
  try {
    const scriptPath = path.resolve(tempDir, "runner.mjs");
    const payloadPath = path.resolve(tempDir, "payload.json");
    if (!scriptPath.startsWith(tempDir + path.sep) || !payloadPath.startsWith(tempDir + path.sep)) {
      throw new Error("Invalid execution path.");
    }

    const payloadJson = JSON.stringify({
      fnName: problem.functionName,
      problemId: problem.id,
      code: executableCode,
      tests: tests.map((t, idx) => ({ index: idx, args: t.args, expected: t.expected })),
    });

    const jsRunner = `
import fs from "node:fs";
import vm from "node:vm";

const PAYLOAD = JSON.parse(fs.readFileSync("payload.json", "utf8"));
const RESULT_MARKER = ${JSON.stringify(RESULT_MARKER)};

function isCorrect(problemId, args, expected, actual) {
  if (problemId === "two-sum") {
    if (!Array.isArray(actual) || actual.length !== 2) return false;
    const [i, j] = actual;
    const nums = args[0];
    const target = args[1];
    return (
      Number.isInteger(i) &&
      Number.isInteger(j) &&
      i !== j &&
      i >= 0 &&
      j >= 0 &&
      i < nums.length &&
      j < nums.length &&
      nums[i] + nums[j] === target
    );
  }
  return JSON.stringify(actual) === JSON.stringify(expected);
}

let logs = [];
const sandboxConsole = {
  log: (...args) => {
    if (logs.length < 50) {
      logs.push(args.map((a) => (typeof a === "object" ? JSON.stringify(a) : String(a))).join(" "));
    }
  },
  warn: (...args) => sandboxConsole.log(...args),
  error: (...args) => sandboxConsole.log(...args),
};

const context = vm.createContext({
  console: sandboxConsole,
  Math,
  Map,
  Set,
  Array,
  Object,
  JSON,
  Number,
  String,
  Boolean,
  RegExp,
  Int32Array,
  Uint32Array,
  Float64Array,
  parseInt,
  parseFloat,
  isNaN,
  isFinite,
  Infinity,
  NaN,
  undefined,
});

try {
  vm.runInContext("var globalThis = this;", context);
  vm.runInContext(
    PAYLOAD.code +
      "\\n;this.__userFn = (typeof " +
      PAYLOAD.fnName +
      " === 'function') ? " +
      PAYLOAD.fnName +
      " : (typeof Solution === 'function' ? (() => { const s = new Solution(); return typeof s['" +
      PAYLOAD.fnName +
      "'] === 'function' ? s['" +
      PAYLOAD.fnName +
      "'].bind(s) : null; })() : null);",
    context,
    { timeout: 1500 }
  );
} catch (err) {
  console.log(RESULT_MARKER + JSON.stringify({
    compileError: err && err.message ? err.name + ": " + err.message : String(err),
    results: [],
    runtimeMs: 0,
  }));
  process.exit(0);
}

if (typeof context.__userFn !== "function") {
  console.log(RESULT_MARKER + JSON.stringify({
    compileError: "Function '" + PAYLOAD.fnName + "' was not found. Keep the starter function signature.",
    results: [],
    runtimeMs: 0,
  }));
  process.exit(0);
}

const results = [];
const start = performance.now();

for (const t of PAYLOAD.tests) {
  logs = [];
  try {
    context.__testArgs = structuredClone(t.args);
    const actual = vm.runInContext("this.__userFn(...this.__testArgs)", context, { timeout: 1500 });
    const passed = isCorrect(PAYLOAD.problemId, t.args, t.expected, actual);
    results.push({
      index: t.index,
      passed,
      actual: actual === undefined ? "undefined" : JSON.stringify(actual),
      stdout: logs.join("\\n").slice(0, 2000),
    });
  } catch (err) {
    results.push({
      index: t.index,
      passed: false,
      actual: "error",
      stdout: logs.join("\\n").slice(0, 2000),
      error: err && err.message ? err.name + ": " + err.message : String(err),
    });
  }
}

const runtimeMs = Math.max(1, Math.round(performance.now() - start));
console.log(RESULT_MARKER + JSON.stringify({ results, runtimeMs }));
`;

    await fs.writeFile(payloadPath, payloadJson, "utf8");
    await fs.writeFile(scriptPath, jsRunner, "utf8");
    const run = await spawnSandboxed("node", ["--max-old-space-size=128", scriptPath], tempDir);
    return parseSubprocessResult(problem, language, tests, run);
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true }).catch(() => {});
  }
}

function parseSubprocessResult(
  problem: CodingProblem,
  language: CodeLanguage,
  tests: ServerTestCase[],
  run: { stdout: string; stderr: string; exitCode: number | null; timedOut: boolean }
): CodeExecutionResponse {
  const mode: "run" | "submit" = tests.every((t) => t.isSample) ? "run" : "submit";

  if (run.timedOut) {
    return {
      status: "Time Limit Exceeded",
      language,
      mode,
      passedCount: 0,
      totalCount: tests.length,
      runtimeMs: EXEC_TIMEOUT_MS,
      compileError: `Execution exceeded ${EXEC_TIMEOUT_MS}ms time limit. Check for infinite loops.`,
      judgeMode: "native",
      results: [],
    };
  }

  const markerIdx = run.stdout.lastIndexOf(RESULT_MARKER);
  if (markerIdx === -1) {
    return {
      status: "Runtime Error",
      language,
      mode,
      passedCount: 0,
      totalCount: tests.length,
      runtimeMs: 0,
      compileError: (run.stderr || run.stdout || "Execution failed unexpectedly.").trim(),
      judgeMode: "native",
      results: [],
    };
  }

  const jsonLine = run.stdout.slice(markerIdx + RESULT_MARKER.length).trim();
  const parsed = JSON.parse(jsonLine) as {
    compileError?: string;
    runtimeMs?: number;
    results: { index: number; passed: boolean; actual: string; stdout: string; error?: string }[];
  };

  if (parsed.compileError) {
    return {
      status: "Compile Error",
      language,
      mode,
      passedCount: 0,
      totalCount: tests.length,
      runtimeMs: 0,
      compileError: parsed.compileError,
      judgeMode: "native",
      results: [],
    };
  }

  const mapped: ExecutionTestResult[] = parsed.results.map((r, i) => {
    const tc = tests[r.index ?? i];
    let parsedActual: unknown = r.actual;
    try {
      parsedActual = JSON.parse(r.actual);
    } catch {
      parsedActual = r.actual;
    }
    const passed = r.error
      ? false
      : isTestAnswerCorrect(problem.id, tc.args, tc.expected, parsedActual);

    return {
      index: (r.index ?? i) + 1,
      isSample: tc.isSample,
      input: tc.displayInput,
      expected: formatValue(tc.expected),
      actual: r.actual,
      stdout: r.stdout || "",
      passed,
      error: r.error,
    };
  });

  const passedCount = mapped.filter((m) => m.passed).length;
  const hasRuntimeErr = mapped.some((m) => Boolean(m.error));
  const status =
    passedCount === tests.length
      ? "Accepted"
      : hasRuntimeErr
        ? "Runtime Error"
        : "Wrong Answer";

  return {
    status,
    language,
    mode,
    passedCount,
    totalCount: tests.length,
    runtimeMs: parsed.runtimeMs ?? 1,
    judgeMode: "native",
    results: mapped,
  };
}

export async function executeCodingSubmission(params: {
  problemId: string;
  language: CodeLanguage;
  code: string;
  mode: "run" | "submit";
}): Promise<CodeExecutionResponse> {
  const problem = CODING_PROBLEMS.find((p) => p.id === params.problemId);
  if (!problem) {
    throw new Error(`Unknown problem '${params.problemId}'.`);
  }

  const allTests = TEST_SUITE_BY_PROBLEM[problem.id];
  if (!allTests || allTests.length === 0) {
    throw new Error(`No test cases configured for '${problem.id}'.`);
  }

  const tests = params.mode === "run" ? allTests.filter((t) => t.isSample) : allTests;

  if (params.language === "python") {
    return runPythonTests(problem, params.code, tests);
  }
  if (params.language === "javascript" || params.language === "typescript") {
    return runNodeTests(problem, params.language, params.code, tests);
  }

  // Java fallback using server-side Gemini sandbox evaluator since JDK is not installed in container
  const start = Date.now();
  const javaRes = await evaluateJavaCode({
    problemTitle: problem.title,
    problemDescription: problem.description,
    functionName: problem.functionName,
    code: params.code,
    tests: tests.map((t, idx) => ({
      index: idx,
      args: t.args,
      expected: t.expected,
    })),
  });
  const runtimeMs = Math.max(12, Date.now() - start);

  if (javaRes.compileError && javaRes.compileError.trim().length > 0) {
    return {
      status: "Compile Error",
      language: "java",
      mode: params.mode,
      passedCount: 0,
      totalCount: tests.length,
      runtimeMs,
      compileError: javaRes.compileError,
      judgeMode: "ai-sandbox",
      results: [],
    };
  }

  const results: ExecutionTestResult[] = tests.map((tc, idx) => {
    const found = javaRes.results.find((r) => r.index === idx) || javaRes.results[idx];
    return {
      index: idx + 1,
      isSample: tc.isSample,
      input: tc.displayInput,
      expected: formatValue(tc.expected),
      actual: found?.actual ?? "no output",
      stdout: found?.stdout ?? "",
      passed: Boolean(found?.passed),
      error: found?.error || undefined,
    };
  });

  const passedCount = results.filter((r) => r.passed).length;
  const hasErr = results.some((r) => Boolean(r.error));
  const status =
    passedCount === tests.length
      ? "Accepted"
      : hasErr
        ? "Runtime Error"
        : "Wrong Answer";

  return {
    status,
    language: "java",
    mode: params.mode,
    passedCount,
    totalCount: tests.length,
    runtimeMs,
    judgeMode: "ai-sandbox",
    results,
  };
}
