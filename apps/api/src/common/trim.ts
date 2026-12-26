import { Transform } from 'class-transformer';

/** Trims surrounding whitespace from a string property; leaves other types for the validators to reject. */
export const Trim = () =>
  Transform(({ value }) => (typeof value === 'string' ? value.trim() : value));
