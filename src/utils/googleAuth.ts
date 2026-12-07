import { JWT } from "google-auth-library";

// The service account reads and edits events as itself, so it needs no domain-wide delegation grant for this scope
const calendarEventsScope = "https://www.googleapis.com/auth/calendar.events";

// Creating meetings needs a delegated user, so this must be in the service account's domain-wide delegation grant
const meetCreateScope = "https://www.googleapis.com/auth/meetings.space.created";

export interface MeetAuthConfig {
  /** The service account's JSON key. */
  serviceAccountKey?: string;
  /** The Workspace user the service account acts as through domain-wide delegation, and who owns the meetings. */
  impersonatedUser?: string;
}

export interface GoogleAuthConfig {
  /** The service account's JSON key. */
  serviceAccountKey?: string;
  /** The calendar shared with the service account. */
  calendarId?: string;
}

/**
 * Creates the credential used for Google Calendar: the service account acting as itself, which can read and edit
 * events on the calendars shared with it.
 * @param config The service account key and the calendar it reads.
 * @returns The credential to pass to the Google APIs.
 * @throws Error if the key or calendar ID is missing, or the key is malformed. The key is never included in the message.
 */
export function createGoogleAuth(config: GoogleAuthConfig): JWT {
  const { serviceAccountKey, calendarId } = config;
  if (!serviceAccountKey) {
    throw new Error("MINERVA_GOOGLE_SERVICE_ACCOUNT is required");
  }
  if (!calendarId) {
    throw new Error("MINERVA_GOOGLE_CALENDAR_ID is required");
  }

  const { client_email, private_key } = parseServiceAccountKey(serviceAccountKey);
  return new JWT({ email: client_email, key: private_key, scopes: [calendarEventsScope] });
}

/**
 * Creates the credential for creating Google Meet meetings. Meet only accepts user credentials, so the service
 * account acts as the impersonated user through domain-wide delegation.
 * @param config The service account key and the user to act as.
 * @returns The credential.
 * @throws Error if either value is missing, or the key is malformed. The key is never included in the message.
 */
export function createMeetAuth(config: MeetAuthConfig): JWT {
  const { serviceAccountKey, impersonatedUser } = config;
  if (!serviceAccountKey) {
    throw new Error("MINERVA_GOOGLE_SERVICE_ACCOUNT is required");
  }
  if (!impersonatedUser) {
    throw new Error("MINERVA_GOOGLE_IMPERSONATED_USER is required");
  }

  const { client_email, private_key } = parseServiceAccountKey(serviceAccountKey);
  return new JWT({ email: client_email, key: private_key, scopes: [meetCreateScope], subject: impersonatedUser });
}

/**
 * Parses and checks the service account's JSON key.
 * @param serviceAccountKey The service account's JSON key.
 * @returns The key's email and private key.
 * @throws Error if the key is not JSON or is missing a field. The key is never included in the message.
 */
function parseServiceAccountKey(serviceAccountKey: string): { client_email: string; private_key: string } {
  let key: { client_email?: string; private_key?: string };
  try {
    key = JSON.parse(serviceAccountKey);
  } catch {
    // The parser's own message can quote part of the input, which would leak the key into logs
    throw new Error("MINERVA_GOOGLE_SERVICE_ACCOUNT is not valid JSON");
  }
  if (!key.client_email || !key.private_key) {
    throw new Error("MINERVA_GOOGLE_SERVICE_ACCOUNT must contain client_email and private_key");
  }
  return { client_email: key.client_email, private_key: key.private_key };
}
