const ITERATIONS = 600_000;
const KEY_LENGTH = 256;

function toBase64(bytes: Uint8Array): string {
  let binary = "";

  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }

  return btoa(binary);
}

function fromBase64(value: string): Uint8Array {
  return Uint8Array.from(
    atob(value),
    (character) => character.charCodeAt(0)
  );
}

async function deriveKey(
  password: string,
  salt: Uint8Array,
  iterations: number
): Promise<ArrayBuffer> {
  const passwordKey = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );

  return crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      hash: "SHA-256",
      salt,
      iterations,
    },
    passwordKey,
    KEY_LENGTH
  );
}

export async function hashPassword(
  password: string
): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));

  const derivedKey = await deriveKey(
    password,
    salt,
    ITERATIONS
  );

  return [
    "pbkdf2-sha256",
    ITERATIONS,
    toBase64(salt),
    toBase64(new Uint8Array(derivedKey)),
  ].join("$");
}

export async function verifyPassword(
  password: string,
  storedHash: string
): Promise<boolean> {
  const [algorithm, iterationsValue, saltValue, hashValue] =
    storedHash.split("$");

  if (
    algorithm !== "pbkdf2-sha256" ||
    !iterationsValue ||
    !saltValue ||
    !hashValue
  ) {
    return false;
  }

  const iterations = Number(iterationsValue);

  if (
    !Number.isSafeInteger(iterations) ||
    iterations < 100_000 ||
    iterations > 1_000_000
  ) {
    return false;
  }

  try {
    const salt = fromBase64(saltValue);
    const expectedHash = fromBase64(hashValue);

    if (salt.length !== 16 || expectedHash.length !== 32) {
      return false;
    }

    const derivedKey = new Uint8Array(
      await deriveKey(password, salt, iterations)
    );

    let difference = 0;

    for (let i = 0; i < derivedKey.length; i++) {
        difference |= derivedKey[i] ^ expectedHash[i];
    }

    return difference === 0;
  } catch {
    return false;
  }
}
