export const SOCIAL_CHANNEL_LABELS: Record<string, string> = {
  meta_ads: 'Meta Ads',
  google_ads: 'Google Ads',
  tiktok_ads: 'TikTok Ads',
  linkedin_ads: 'LinkedIn Ads',
};

export const PUB_STATUS_META: Record<
  string,
  { label: string; variant: 'success' | 'info' | 'secondary' }
> = {
  publiee: { label: 'Publiée', variant: 'success' },
  programmee: { label: 'Programmée', variant: 'info' },
  brouillon: { label: 'Brouillon', variant: 'secondary' },
};

export const CAMPAIGN_STATUS_META: Record<
  string,
  { label: string; variant: 'success' | 'info' | 'warning' }
> = {
  terminee: { label: 'Terminée', variant: 'success' },
  en_cours: { label: 'En cours', variant: 'info' },
  programmee: { label: 'Programmée', variant: 'warning' },
};

export const DIAGNOSTIC_VARIANT_MAP: Record<
  string,
  'success' | 'info' | 'warning' | 'secondary'
> = {
  Performant: 'success',
  Stable: 'info',
  'À optimiser': 'warning',
  'À venir': 'secondary',
};

export function formatEurInt(amount: number | null | undefined): string {
  if (amount === null || amount === undefined) return 'N.C.';
  return `${Math.round(amount).toLocaleString('fr-FR')} €`;
}

export function formatEurDec(amount: number | null | undefined): string {
  if (amount === null || amount === undefined) return 'N.C.';
  return `${amount.toLocaleString('fr-FR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} €`;
}

export function formatPct(val: number | null | undefined): string {
  if (val === null || val === undefined) return 'N.C.';
  return `${val.toLocaleString('fr-FR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} %`;
}

export function formatShortDateFr(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}
