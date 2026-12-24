/** A save from an older version: `text` and `version` are the file's as it is now. */
export class Conflict extends Error {
  readonly conflict = true;
  constructor(public text: string, public version: string) { super("The note changed since it was opened."); }
}
/** A request the rules refuse; `status` is the HTTP status the server answers with. */
export class Refused extends Error {
  constructor(message: string, public status = 400) { super(message); }
}
export type Taken = Error & { taken: true };
export const taken = (message: string): Taken => Object.assign(new Error(message), { taken: true as const });
export const isTaken = (e: unknown): e is Taken => !!e && (e as Taken).taken === true;
export const message = (e: unknown) => String((e as Error | null)?.message || e);
