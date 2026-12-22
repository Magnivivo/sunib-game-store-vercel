export function formatPrice(price: number): string {
  if (price === 0) return "FREE";
  return `Rp ${Math.round(price)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;
}

export function formatRupiah(price: number): string {
  return `Rp ${Math.round(price)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;
}

export function getInitials(text: string): string {
  const parts = text.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function computeAge(dateOfBirth: string): string {
  if (!dateOfBirth) return "—";
  const dob = new Date(dateOfBirth);
  if (Number.isNaN(dob.getTime())) return "—";
  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const monthDiff = today.getMonth() - dob.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
    age -= 1;
  }
  return age >= 0 ? `${age} years` : "—";
}

export function formatComputedAge(
  computedAge?: number,
  dateOfBirth?: string
): string {
  if (typeof computedAge === "number" && Number.isFinite(computedAge) && computedAge >= 0) {
    return `${computedAge} years`;
  }
  return computeAge(dateOfBirth ?? "");
}

export interface PasswordValidationResult {
  isValid: boolean;
  checks: {
    minLength: boolean;
    hasUppercase: boolean;
    hasLowercase: boolean;
    hasNumber: boolean;
    hasSpecial: boolean;
  };
}

export function validatePasswordComplexity(
  password: string
): PasswordValidationResult {
  const checks = {
    minLength: password.length >= 8,
    hasUppercase: /[A-Z]/.test(password),
    hasLowercase: /[a-z]/.test(password),
    hasNumber: /\d/.test(password),
    hasSpecial: /[^A-Za-z0-9]/.test(password),
  };

  return {
    isValid:
      checks.minLength &&
      checks.hasUppercase &&
      checks.hasLowercase &&
      checks.hasNumber &&
      checks.hasSpecial,
    checks,
  };
}
