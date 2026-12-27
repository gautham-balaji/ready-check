import type { Role } from "../rules";

const base64url = (bytes: Uint8Array): string =>
  btoa(String.fromCharCode(...bytes)).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");

const sha256 = async (text: string): Promise<Uint8Array> =>
  new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)));

export const newToken = (): string => base64url(crypto.getRandomValues(new Uint8Array(16)));

/**
 * Each player's token is worked out from the coach's, so the coach can always see
 * the links again. It only goes one way: a player can't work out any other token.
 */
export const playerToken = async (coach: string, role: Role): Promise<string> =>
  base64url((await sha256(`player:${role}:${coach}`)).slice(0, 16));

/** Only this is stored, so a leaked database doesn't open anyone's link. */
export const hash = async (token: string): Promise<string> => base64url(await sha256(`stored:${token}`));
