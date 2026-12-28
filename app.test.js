import test from "node:test";
import assert from "node:assert/strict";

import {
  createLocationSession,
  isSessionActive,
  revokeLocationSession
} from "./app.js";

test("requires explicit consent", () => {
  assert.throws(
    () => createLocationSession({ recipientName: "Alex", durationMinutes: 15, consent: false }),
    /Explicit consent/
  );
});

test("creates a bounded session", () => {
  const now = 1_700_000_000_000;
  const session = createLocationSession({
    recipientName: "Alex",
    durationMinutes: 15,
    consent: true,
    now
  });

  assert.equal(session.status, "active");
  assert.equal(session.consent, true);
  assert.equal(session.expiresAt, now + 15 * 60 * 1000);
});

test("session becomes inactive at expiration", () => {
  const now = 1_700_000_000_000;
  const session = createLocationSession({
    recipientName: "Alex",
    durationMinutes: 15,
    consent: true,
    now
  });

  assert.equal(isSessionActive(session, now), true);
  assert.equal(isSessionActive(session, session.expiresAt), false);
});

test("revocation immediately ends the session", () => {
  const session = createLocationSession({
    recipientName: "Alex",
    durationMinutes: 15,
    consent: true,
    now: 1_700_000_000_000
  });
  const revoked = revokeLocationSession(session);

  assert.equal(revoked.status, "revoked");
  assert.equal(isSessionActive(revoked, 1_700_000_000_001), false);
});
