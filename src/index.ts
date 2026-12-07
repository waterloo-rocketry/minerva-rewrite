import { App } from "@slack/bolt";
import * as environment from "./utils/env";
import registerListeners from "./listeners";
import { createGoogleAuth, createMeetAuth } from "./utils/googleAuth";
import { attachMeetingLink } from "./utils/googleCalendar";
import { createMeetingSpace } from "./utils/googleMeet";
import { createMeetingLinkProvider } from "./utils/meetingLinks";
import scheduleTasks from "./scheduled";

import { SlackLogger } from "./classes/SlackLogger";

const missingVariables = environment.findMissingRequiredVariables();
if (missingVariables.length > 0) {
  // Logging to Slack needs these same tokens, so the error can only go to the console. Setting the exit code instead of
  // calling process.exit() lets the message finish writing before the process ends
  console.error(`Minerva cannot start. Set these environment variables: ${missingVariables.join(", ")}`);
  process.exitCode = 1;
} else {
  startMinerva();
}

/**
 * Connects Minerva to Google and Slack, then starts listening for commands and checking for events.
 */
function startMinerva(): void {
  // Read Google Calendar as the service account
  const auth = createGoogleAuth({
    serviceAccountKey: environment.minervaGoogleServiceAccount,
    calendarId: environment.minervaGoogleCalendarId,
  });

  // Create a Meet link for each event that doesn't have one
  const meetAuth = createMeetAuth({
    serviceAccountKey: environment.minervaGoogleServiceAccount,
    impersonatedUser: environment.minervaGoogleImpersonatedUser,
  });
  const getMeetingLink = createMeetingLinkProvider(
    () => createMeetingSpace(meetAuth),
    (event, meetingLink) => attachMeetingLink(auth, event, meetingLink),
  );

  // Initialize app
  const app = new App({
    token: environment.slackBotToken,
    signingSecret: environment.slackSigningSecret,
    socketMode: true,
    appToken: environment.slackAppToken,
  });

  // Register listeners
  registerListeners(app, auth, getMeetingLink);

  // Schedule tasks
  scheduleTasks(app.client, auth, getMeetingLink);

  // Start app
  (async (): Promise<void> => {
    try {
      await app.start();
      SlackLogger.getInstance().info(
        `Minerva has started. Deployment commit hash: \`${environment.deploymentCommitHash}\``,
      );
    } catch (error) {
      SlackLogger.getInstance().error(
        `Minerva has failed to start. Deployment commit hash: \`${environment.deploymentCommitHash}\``,
        error,
      );
    }
  })();
}
