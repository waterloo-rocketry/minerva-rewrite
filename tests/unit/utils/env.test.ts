import { readEnvironmentVariable } from "../../../src/utils/env";

const variableName = "MINERVA_TEST_VARIABLE";

describe("utils/env", () => {
  describe("readEnvironmentVariable", () => {
    afterEach(() => {
      delete process.env[variableName];
    });

    it("reads the value of a variable that is set", () => {
      process.env[variableName] = "team@example.com";

      expect(readEnvironmentVariable(variableName)).toBe("team@example.com");
    });

    // A secret that is not set in the GitHub environment reaches the deployed .env as an empty value. Callers that
    // fall back with `??` would otherwise keep that empty string and send it to Google as a real calendar ID
    it("reports an empty variable as unset", () => {
      process.env[variableName] = "";

      expect(readEnvironmentVariable(variableName)).toBeUndefined();
    });

    it("reports a whitespace-only variable as unset", () => {
      process.env[variableName] = "  \n";

      expect(readEnvironmentVariable(variableName)).toBeUndefined();
    });

    it("reports a variable that is absent as unset", () => {
      expect(readEnvironmentVariable(variableName)).toBeUndefined();
    });

    it("trims the surrounding whitespace off a value", () => {
      process.env[variableName] = " team@example.com\n";

      expect(readEnvironmentVariable(variableName)).toBe("team@example.com");
    });
  });
});
