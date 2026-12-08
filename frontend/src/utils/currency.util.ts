export function formatCurrencyHT(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === '') {
    return '—';
  }
  const num = typeof value === 'string' ? Number(value) : value;
  if (!Number.isFinite(num)) {
    return '—';
  }
  return `${new Intl.NumberFormat('fr-FR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(num)} € HT`;
}

export function formatCompactEur(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === '') {
    return '0 €';
  }
  const num = typeof value === 'string' ? Number(value) : value;
  if (!Number.isFinite(num)) {
    return '0 €';
  }
  if (num >= 1_000_000) {
    return `${(num / 1_000_000).toFixed(2).replace('.', ',')} M€`;
  }
  if (num >= 1_000) {
    return `${Math.round(num / 1_000)} k€`;
  }
  return `${Math.round(num)} €`;
}
