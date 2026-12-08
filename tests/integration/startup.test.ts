import { spawnSync } from "child_process";
import { mkdtempSync, rmSync } from "fs";
import { tmpdir } from "os";
import path from "path";

const repositoryRoot = path.resolve(__dirname, "../..");

const fakeServiceAccountKey = JSON.stringify({
  client_email: "minerva@project.iam.gserviceaccount.com",
  private_key: "-----BEGIN PRIVATE KEY-----\nfake\n-----END PRIVATE KEY-----\n",
});

const configuredEnvironment = {
  SLACK_OAUTH_TOKEN: "xoxb-fake",
  SLACK_APP_TOKEN: "xapp-fake",
  MINERVA_GOOGLE_SERVICE_ACCOUNT: fakeServiceAccountKey,
  MINERVA_GOOGLE_CALENDAR_ID: "team@example.com",
  MINERVA_GOOGLE_IMPERSONATED_USER: "admin@example.com",
};

/**
 * Starts Minerva from its entry point with only the given environment variables, the way the deployed .env provides
 * them. Runs in an empty folder so that a developer's own .env can't fill in the blanks.
 * @param environment The environment variables to start with
 * @returns The exit code and the console output
 */
function startMinerva(environment: Record<string, string>): { status: number | null; output: string } {
  const emptyFolder = mkdtempSync(path.join(tmpdir(), "minerva-startup-"));
  try {
    const result = spawnSync(
      process.execPath,
      ["--require", require.resolve("ts-node/register"), path.join(repositoryRoot, "src/index.ts")],
      {
        cwd: emptyFolder,
        env: { PATH: process.env.PATH, TS_NODE_PROJECT: path.join(repositoryRoot, "tsconfig.json"), ...environment },
        encoding: "utf8",
        // A valid configuration would connect to Slack and never exit; the timeout keeps that from hanging the test
        timeout: 30_000,
      },
    );
    return { status: result.status, output: result.stdout + result.stderr };
  } finally {
    rmSync(emptyFolder, { recursive: true, force: true });
  }
}

describe("startup", () => {
  it("fails with one message naming every required variable that is blank", () => {
    const blankEnvironment = Object.fromEntries(Object.keys(configuredEnvironment).map((name) => [name, ""]));

    const { status, output } = startMinerva(blankEnvironment);

    expect(status).toBe(1);
    expect(output.trim()).toBe(
      "Minerva cannot start. Set these environment variables: SLACK_OAUTH_TOKEN, SLACK_APP_TOKEN, " +
        "MINERVA_GOOGLE_SERVICE_ACCOUNT, MINERVA_GOOGLE_CALENDAR_ID, MINERVA_GOOGLE_IMPERSONATED_USER",
    );
  });

  // Slack's own error for a missing app token never names the variable, so this case once gave no clue what to set
  it("names a whitespace-only variable when the rest are set", () => {
    const { status, output } = startMinerva({ ...configuredEnvironment, SLACK_APP_TOKEN: "  " });

    expect(status).toBe(1);
    expect(output.trim()).toBe("Minerva cannot start. Set these environment variables: SLACK_APP_TOKEN");
  });

  it("fails the same way when a required variable is absent", () => {
    const environmentWithoutCalendar: Record<string, string> = { ...configuredEnvironment };
    delete environmentWithoutCalendar.MINERVA_GOOGLE_CALENDAR_ID;

    const { status, output } = startMinerva(environmentWithoutCalendar);

    expect(status).toBe(1);
    expect(output.trim()).toBe("Minerva cannot start. Set these environment variables: MINERVA_GOOGLE_CALENDAR_ID");
  });
});
