import { JWT } from "google-auth-library";
import { createGoogleAuth, createMeetAuth } from "../../../src/utils/googleAuth";

const calendarId = "team@example.com";
const serviceAccountKey = JSON.stringify({
  client_email: "minerva@project.iam.gserviceaccount.com",
  private_key: "-----BEGIN PRIVATE KEY-----\nfake\n-----END PRIVATE KEY-----\n",
});

describe("utils/googleAuth", () => {
  describe("createGoogleAuth", () => {
    it("uses the service account as itself, without impersonating a user", () => {
      const auth = createGoogleAuth({ serviceAccountKey, calendarId });

      expect(auth).toBeInstanceOf(JWT);
      expect(auth.email).toBe("minerva@project.iam.gserviceaccount.com");
      expect(auth.subject).toBeUndefined();
      expect(auth.scopes).toEqual(["https://www.googleapis.com/auth/calendar.events"]);
    });

    it.each([undefined, ""])("requires the service account key (%p)", (key) => {
      expect(() => createGoogleAuth({ serviceAccountKey: key, calendarId })).toThrow(
        "MINERVA_GOOGLE_SERVICE_ACCOUNT is required",
      );
    });

    it.each([undefined, ""])("requires the calendar ID (%p)", (missingCalendarId) => {
      expect(() => createGoogleAuth({ serviceAccountKey, calendarId: missingCalendarId })).toThrow(
        "MINERVA_GOOGLE_CALENDAR_ID is required",
      );
    });

    it("rejects a key that is not JSON without echoing it", () => {
      const config = { serviceAccountKey: "secret-not-json", calendarId };

      expect(() => createGoogleAuth(config)).toThrow("not valid JSON");
      expect(() => createGoogleAuth(config)).not.toThrow(/secret-not-json/);
    });

    it("rejects a key missing its private key", () => {
      const key = JSON.stringify({ client_email: "minerva@project.iam.gserviceaccount.com" });

      expect(() => createGoogleAuth({ serviceAccountKey: key, calendarId })).toThrow("client_email and private_key");
    });
  });

  describe("createMeetAuth", () => {
    it("acts as the impersonated user to create meetings", () => {
      const auth = createMeetAuth({ serviceAccountKey, impersonatedUser: "admin@example.com" });

      expect(auth).toBeInstanceOf(JWT);
      expect(auth.email).toBe("minerva@project.iam.gserviceaccount.com");
      expect(auth.subject).toBe("admin@example.com");
      expect(auth.scopes).toEqual(["https://www.googleapis.com/auth/meetings.space.created"]);
    });

    it.each([undefined, ""])("requires the impersonated user (%p)", (impersonatedUser) => {
      expect(() => createMeetAuth({ serviceAccountKey, impersonatedUser })).toThrow(
        "MINERVA_GOOGLE_IMPERSONATED_USER is required",
      );
    });

    it.each([undefined, ""])("requires the service account key (%p)", (key) => {
      expect(() => createMeetAuth({ serviceAccountKey: key, impersonatedUser: "admin@example.com" })).toThrow(
        "MINERVA_GOOGLE_SERVICE_ACCOUNT is required",
      );
    });

    it("rejects a key that is not JSON without echoing it", () => {
      const config = { serviceAccountKey: "secret-not-json", impersonatedUser: "admin@example.com" };

      expect(() => createMeetAuth(config)).toThrow("not valid JSON");
      expect(() => createMeetAuth(config)).not.toThrow(/secret-not-json/);
    });
  });
});
