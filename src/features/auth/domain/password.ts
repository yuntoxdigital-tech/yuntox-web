export interface PasswordRule {
  readonly id: string;
  readonly label: string;
  readonly test: (password: string) => boolean;
}

export const PASSWORD_RULES: readonly PasswordRule[] = [
  { id: 'length', label: '8 caracteres', test: (password) => password.length >= 8 },
  { id: 'uppercase', label: 'Una mayúscula', test: (password) => /\p{Lu}/u.test(password) },
  { id: 'lowercase', label: 'Una minúscula', test: (password) => /\p{Ll}/u.test(password) },
  { id: 'number', label: 'Un número', test: (password) => /\d/.test(password) },
  { id: 'symbol', label: 'Un símbolo', test: (password) => /[^\p{L}\p{N}\s]/u.test(password) },
];

export const isStrongPassword = (password: string): boolean =>
  PASSWORD_RULES.every((rule) => rule.test(password));
