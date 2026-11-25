export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

export function formatPKR(amount: number): string {
  return `PKR ${new Intl.NumberFormat("en-PK").format(amount)}`;
}
