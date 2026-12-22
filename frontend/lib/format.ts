export function formatPrice(price: number): string {
  if (price === 0) return "FREE";
  return `Rp ${price.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;
}

export function formatRupiah(price: number): string {
  return `Rp ${price.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;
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
  const today = new Date("2026-12-20");
  let age = today.getFullYear() - dob.getFullYear();
  const monthDiff = today.getMonth() - dob.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
    age -= 1;
  }
  return age >= 0 ? `${age} years` : "—";
}
