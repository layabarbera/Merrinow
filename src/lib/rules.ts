export const LIMITS = { name: 50, wish: 500, letter: 5000, giftNote: 300 };
const COMMON = ["password", "12345678", "qwerty", "iloveyou", "birthday", "letmein", "welcome", "abc123", "merrinow"];

export function usernameProblem(u: string) {
  return /^[a-z0-9_]{3,24}$/.test(u) ? null : "Use 3 to 24 lowercase letters, numbers or underscores.";
}
export function passwordProblem(p: string, username: string) {
  if (p.length < 10) return "Use at least 10 characters.";
  if (p.length > 72) return "Use 72 characters or fewer.";
  if (!/[a-zA-Z]/.test(p) || !/[^a-zA-Z]/.test(p)) return "Mix letters with at least one number or symbol.";
  const low = p.toLowerCase();
  if (username && low.includes(username)) return "Do not use your username in your password.";
  if (COMMON.some((c) => low.replace(/[^a-z0-9]/g, "").replace(/\d{0,4}$/, "") === c || low === c)) return "That password is too easy to guess.";
  return null;
}
