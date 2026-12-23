/** Mexican phone numbers are stored as ten national digits; the prefix is added at the network boundary. */
export const COUNTRY_CODE = '+52';

export const isPhone = (text: string): boolean => /^\d{10}$/.test(text);

export const onlyDigits = (text: string): string => text.replace(/\D/g, '');

/** Accepts what people paste: "55 1234 5678" or "+52 55 1234 5678". */
export const toNationalPhone = (text: string): string => onlyDigits(text).replace(/^52(?=\d{10}$)/, '');

export const formatPhone = (phone: string): string =>
  `${COUNTRY_CODE} ${phone.slice(0, 2)} ${phone.slice(2, 6)} ${phone.slice(6)}`;

export const maskPhone = (phone: string): string =>
  `${COUNTRY_CODE} ${phone.slice(0, 2)} •••• ${phone.slice(6)}`;
