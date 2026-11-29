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

export const environment = readEnvironmentVariable("NODE_ENV");
export const slackBotToken = readEnvironmentVariable("SLACK_OAUTH_TOKEN");
export const slackSigningSecret = readEnvironmentVariable("SLACK_SIGNING_SECRET");
export const slackAppToken = readEnvironmentVariable("SLACK_APP_TOKEN");
export const googleAccountClient = readEnvironmentVariable("GOOGLE_ACCOUNT_CLIENT");
export const googleAccountSecret = readEnvironmentVariable("GOOGLE_ACCOUNT_SECRET");
export const googleAccountToken = readEnvironmentVariable("GOOGLE_ACCOUNT_TOKEN");
export const googleAccountOauthRedirect = readEnvironmentVariable("GOOGLE_ACCOUNT_OAUTH_REDIRECT");
export const minervaGoogleServiceAccount = readEnvironmentVariable("MINERVA_GOOGLE_SERVICE_ACCOUNT");
export const minervaGoogleImpersonatedUser = readEnvironmentVariable("MINERVA_GOOGLE_IMPERSONATED_USER");
export const minervaGoogleCalendarId = readEnvironmentVariable("MINERVA_GOOGLE_CALENDAR_ID");
export const deploymentCommitHash = readEnvironmentVariable("DEPLOY_COMMIT_SHA");
