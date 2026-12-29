/** The shape of the token of a link: 16 random bytes, written as 22 characters. */
const TOKEN = /^[A-Za-z0-9_-]{22}$/;

export const isToken = (value: string): boolean => TOKEN.test(value);
