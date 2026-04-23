export const FIREBASE_CONFIG_GLOBAL = "WEB_HIGHLIGHTER_FIREBASE_CONFIG";

export const REQUIRED_FIREBASE_CONFIG_KEYS = Object.freeze([
  "apiKey",
  "authDomain",
  "projectId",
  "storageBucket",
  "messagingSenderId",
  "appId"
]);

export const OPTIONAL_FIREBASE_CONFIG_KEYS = Object.freeze(["measurementId"]);

export function readFirebaseConfig(
  source = globalThis[FIREBASE_CONFIG_GLOBAL] ?? {}
) {
  const config = {};

  for (const key of [
    ...REQUIRED_FIREBASE_CONFIG_KEYS,
    ...OPTIONAL_FIREBASE_CONFIG_KEYS
  ]) {
    if (typeof source[key] === "string" && source[key].trim() !== "") {
      config[key] = source[key].trim();
    }
  }

  return config;
}

export function getMissingFirebaseConfigKeys(config) {
  return REQUIRED_FIREBASE_CONFIG_KEYS.filter(
    (key) => typeof config[key] !== "string" || config[key].trim() === ""
  );
}

export function assertFirebaseConfig(config) {
  const missingKeys = getMissingFirebaseConfigKeys(config);

  if (missingKeys.length > 0) {
    throw new Error(
      `Missing Firebase config keys: ${missingKeys.join(", ")}`
    );
  }

  return config;
}
