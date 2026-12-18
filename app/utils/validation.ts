// Shared form validation (kept in sync with Lingo-server/src/lib/validate.ts).

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PASSWORD_RE = /^(?=.*[0-9])(?=.*[!@#$%^&*])[A-Za-z0-9!@#$%^&*]{8,64}$/;

/** Any well-formed email address (not only Gmail). */
export const isValidEmail = (email: string) => EMAIL_RE.test(email.trim().toLowerCase());

/** 8+ characters with at least one number and one special character (!@#$%^&*). */
export const isStrongPassword = (password: string) => PASSWORD_RE.test(password);
