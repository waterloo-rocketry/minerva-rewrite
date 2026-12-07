import { config } from "dotenv";

config();

/**
 * Reads an environment variable, treating a blank value as an unset one.
 *
 * The deploy workflows write a line for every variable, so a secret or variable that is not set in the GitHub
 * environment reaches us as an empty string instead of being absent. Consumers disagree about empty strings: a
 * `value ?? fallback` keeps them, while an `if (value)` guard rejects them. Rejecting them here keeps every consumer
 * on the "not configured" path.
 * @param name The name of the environment variable to read.
 * @returns The value of the variable, or undefined if it is missing, empty, or only whitespace.
 */
export function readEnvironmentVariable(name: string): string | undefined {
  const value = process.env[name]?.trim();
  return value === "" ? undefined : value;
}

// Socket mode doesn't check request signatures, so SLACK_SIGNING_SECRET is not required
const requiredVariableNames = [
  "SLACK_OAUTH_TOKEN",
  "SLACK_APP_TOKEN",
  "MINERVA_GOOGLE_SERVICE_ACCOUNT",
  "MINERVA_GOOGLE_CALENDAR_ID",
  "MINERVA_GOOGLE_IMPERSONATED_USER",
];

/**
 * Lists the environment variables Minerva can't start without that are missing or blank.
 * @returns The names of those variables, or an empty list if all of them are set.
 */
export function findMissingRequiredVariables(): string[] {
  return requiredVariableNames.filter((name) => readEnvironmentVariable(name) === undefined);
}

export const environment = readEnvironmentVariable("NODE_ENV");
export const slackBotToken = readEnvironmentVariable("SLACK_OAUTH_TOKEN");
export const slackSigningSecret = readEnvironmentVariable("SLACK_SIGNING_SECRET");
export const slackAppToken = readEnvironmentVariable("SLACK_APP_TOKEN");
export const minervaGoogleServiceAccount = readEnvironmentVariable("MINERVA_GOOGLE_SERVICE_ACCOUNT");
export const minervaGoogleImpersonatedUser = readEnvironmentVariable("MINERVA_GOOGLE_IMPERSONATED_USER");
export const minervaGoogleCalendarId = readEnvironmentVariable("MINERVA_GOOGLE_CALENDAR_ID");
export const deploymentCommitHash = readEnvironmentVariable("DEPLOY_COMMIT_SHA");
