export const STORAGE_KEY = "consent-location-session";

export function createLocationSession({ recipientName, durationMinutes, consent, now = Date.now() }) {
  const recipient = recipientName?.trim();
  const duration = Number(durationMinutes);

  if (!consent) {
    throw new Error("Explicit consent is required.");
  }
  if (!recipient) {
    throw new Error("A recipient name is required.");
  }
  if (!Number.isInteger(duration) || duration < 1 || duration > 60) {
    throw new Error("Duration must be between 1 and 60 minutes.");
  }

  return {
    id: globalThis.crypto?.randomUUID?.() ?? `${now}-${Math.random().toString(16).slice(2)}`,
    recipientName: recipient,
    consent: true,
    status: "active",
    startedAt: now,
    expiresAt: now + duration * 60 * 1000
  };
}

export function isSessionActive(session, now = Date.now()) {
  return Boolean(
    session &&
    session.status === "active" &&
    session.consent === true &&
    Number.isFinite(session.expiresAt) &&
    now < session.expiresAt
  );
}

export function revokeLocationSession(session) {
  if (!session) return null;
  return { ...session, status: "revoked", revokedAt: Date.now() };
}

function readSession() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY));
  } catch {
    return null;
  }
}

function saveSession(session) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
}

function formatTime(timestamp) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "short",
    timeStyle: "short"
  }).format(timestamp);
}

function initializeBrowserApp() {
  const form = document.querySelector("#share-form");
  const sessionSection = document.querySelector("#session");
  const sessionDetails = document.querySelector("#session-details");
  const locationDetails = document.querySelector("#location-details");
  const revokeButton = document.querySelector("#revoke-button");
  const status = document.querySelector("#status");

  if (!form || !sessionSection) return;

  function renderSession(session) {
    if (isSessionActive(session)) {
      form.hidden = true;
      sessionSection.hidden = false;
      sessionDetails.textContent = `Recipient: ${session.recipientName}; expires ${formatTime(session.expiresAt)}.`;
      return;
    }

    if (session?.status === "revoked") {
      status.textContent = "Location sharing stopped.";
    } else if (session) {
      status.textContent = "This sharing session expired.";
    }

    form.hidden = false;
    sessionSection.hidden = true;
  }

  renderSession(readSession());

  revokeButton.addEventListener("click", () => {
    const current = readSession();
    if (current) {
      const revoked = revokeLocationSession(current);
      saveSession(revoked);
      renderSession(revoked);
      locationDetails.textContent = "";
    }
  });

  const correctedSubmit = (event) => {
    event.preventDefault();
    status.textContent = "";

    const recipientName = new FormData(form).get("recipient");
    const durationMinutes = new FormData(form).get("duration");
    const consent = form.elements.consent.checked;

    let session;
    try {
      session = createLocationSession({ recipientName, durationMinutes, consent });
    } catch (error) {
      status.textContent = error.message;
      return;
    }

    if (!navigator.geolocation) {
      status.textContent = "This browser does not support location sharing.";
      return;
    }

    status.textContent = "Waiting for device location permission...";
    navigator.geolocation.getCurrentPosition(
      (position) => {
        saveSession(session);
        locationDetails.textContent =
          `Approximate coordinates: ${position.coords.latitude.toFixed(4)}, ` +
          `${position.coords.longitude.toFixed(4)}. This prototype does not transmit them.`;
        renderSession(session);
        status.textContent = "Location sharing is active.";
      },
      () => {
        status.textContent = "Location permission was denied or unavailable. No sharing session was started.";
      },
      { enableHighAccuracy: false, maximumAge: 60 * 1000, timeout: 15 * 1000 }
    );
  };

  form.addEventListener("submit", correctedSubmit);
}

if (typeof document !== "undefined") {
  initializeBrowserApp();
}
