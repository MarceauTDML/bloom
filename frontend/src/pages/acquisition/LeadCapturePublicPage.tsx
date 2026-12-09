import { FormEvent, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { BloomLogo } from '@/components/shared/BloomLogo';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  useCapturePublicLeadMutation,
  useGetPublicCampaignsQuery,
} from '@/store/api/contactsApi';
import { InboundCaptureResult } from '@/types/crm.types';
import {
  AcquisitionChannel,
  ClientSector,
  COMPANY_SIZE_LABELS,
  CompanySize,
  SECTOR_LABELS,
} from '@/types/enums.types';

const SECTORS = Object.keys(SECTOR_LABELS) as ClientSector[];
const SIZES = Object.keys(COMPANY_SIZE_LABELS) as CompanySize[];

export function LeadCapturePublicPage() {
  const campaignsQuery = useGetPublicCampaignsQuery();
  const [captureLead, { isLoading }] = useCapturePublicLeadMutation();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [isDecisionMaker, setIsDecisionMaker] = useState(true);
  const [companyName, setCompanyName] = useState('');
  const [sector, setSector] = useState<ClientSector>('COMMERCE_ECOMMERCE');
  const [size, setSize] = useState<CompanySize>('ETI');
  const [campaignId, setCampaignId] = useState('');
  const [message, setMessage] = useState('');
  const [requestQuote, setRequestQuote] = useState(true);
  const [result, setResult] = useState<InboundCaptureResult | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    try {
      const selectedCampaign = campaignsQuery.data?.data.find((c) => c.id === campaignId);
      const channel: AcquisitionChannel = selectedCampaign?.channel ?? 'INBOUND_WEB_FORM';

      const res = await captureLead({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        jobTitle: jobTitle.trim() || undefined,
        isDecisionMaker,
        companyName: companyName.trim(),
        sector,
        size,
        channel,
        campaignId: campaignId || undefined,
        sourceDetail: 'Formulaire Demande de Devis Site Vitrine Bloom',
        message: message.trim() || undefined,
        requestQuote,
      }).unwrap();

      setResult(res.data);
    } catch {
      setErrorMsg('Impossible d’envoyer votre demande. Vérifiez les champs saisis.');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0C1429] via-[#142347] to-[#192D55] px-4 py-10">
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="flex items-center justify-between text-white">
          <div className="flex items-center gap-4">
            <BloomLogo variant="wordmark" surface="dark" className="h-8 w-auto shrink-0" />
            <div className="border-l border-white/15 pl-4">
              <h1 className="text-base font-bold leading-tight">Demande de devis B2B</h1>
              <p className="text-xs text-[#A8D5F5]">
                Démo live Workflow 1 : Capture, Scoring &amp; Attribution Round-Robin
              </p>
            </div>
          </div>
          <Link to="/dashboard">
            <Button variant="outline" size="sm" className="border-slate-700 bg-slate-900 text-white">
              <ArrowLeft className="h-4 w-4" />
              Retour CRM
            </Button>
          </Link>
        </div>

        {result ? (
          <Card className="border-emerald-300 bg-white">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-emerald-800">
                <CheckCircle2 className="h-5 w-5" />
                Lead enregistré dans Bloom CRM !
              </CardTitle>
              <CardDescription>
                {result.deduplicated
                  ? 'Contact existant détecté et enrichi (dédoublonnage automatique).'
                  : 'Nouveau prospect créé avec traçabilité marketing complète.'}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-lg border bg-slate-50 p-3">
                  <p className="text-xs text-muted-foreground">Score calculé</p>
                  <p className="mt-1 text-xl font-bold text-emerald-800">{result.leadScore} / 100</p>
                </div>
                <div className="rounded-lg border bg-slate-50 p-3">
                  <p className="text-xs text-muted-foreground">Statut</p>
                  <div className="mt-1">
                    <Badge variant="success">{result.contact.leadStatus}</Badge>
                  </div>
                </div>
              </div>

              {result.assignedSalesRep && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3">
                  <p className="text-xs font-semibold text-emerald-900">
                    Attribution automatique Round-Robin effectuée :
                  </p>
                  <p className="mt-1 font-medium text-emerald-950">
                    {result.assignedSalesRep.firstName} {result.assignedSalesRep.lastName} (
                    {result.assignedSalesRep.jobTitle}) — {result.assignedSalesRep.email}
                  </p>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" onClick={() => setResult(null)}>
                  Soumettre un autre prospect
                </Button>
                <Link to="/acquisition/leads">
                  <Button>Voir dans Leads Entrants</Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>Parlez-nous de votre projet digital</CardTitle>
              <CardDescription>
                Marketing Digital • Développement Web & UX/UI • Maintenance & Hébergement
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                {errorMsg && (
                  <p className="rounded border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                    {errorMsg}
                  </p>
                )}

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label className="text-xs font-medium">Prénom *</label>
                    <Input value={firstName} onChange={(e) => setFirstName(e.target.value)} required />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium">Nom *</label>
                    <Input value={lastName} onChange={(e) => setLastName(e.target.value)} required />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label className="text-xs font-medium">Email professionnel *</label>
                    <Input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium">Téléphone</label>
                    <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label className="text-xs font-medium">Entreprise *</label>
                    <Input
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium">Fonction</label>
                    <Input value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="space-y-1">
                    <label className="text-xs font-medium">Secteur</label>
                    <select
                      value={sector}
                      onChange={(e) => setSector(e.target.value as ClientSector)}
                      className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
                    >
                      {SECTORS.map((sec) => (
                        <option key={sec} value={sec}>
                          {SECTOR_LABELS[sec]}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium">Taille</label>
                    <select
                      value={size}
                      onChange={(e) => setSize(e.target.value as CompanySize)}
                      className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
                    >
                      {SIZES.map((sz) => (
                        <option key={sz} value={sz}>
                          {COMPANY_SIZE_LABELS[sz]}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium">Campagne source</label>
                    <select
                      value={campaignId}
                      onChange={(e) => setCampaignId(e.target.value)}
                      className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
                    >
                      <option value="">Formulaire direct site Bloom</option>
                      {(campaignsQuery.data?.data ?? []).map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.code} — {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium">Votre besoin</label>
                  <Textarea
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    rows={3}
                    placeholder="Refonte e-commerce, acquisition LinkedIn/SEO, maintenance..."
                  />
                </div>

                <div className="flex flex-col gap-2 text-sm">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={isDecisionMaker}
                      onChange={(e) => setIsDecisionMaker(e.target.checked)}
                    />
                    Je suis décisionnaire sur ce projet (+30 pts scoring)
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={requestQuote}
                      onChange={(e) => setRequestQuote(e.target.checked)}
                    />
                    Demande de devis immédiate (déclenche qualification + Round-Robin commercial)
                  </label>
                </div>

                <Button type="submit" className="w-full" disabled={isLoading}>
                  {isLoading ? 'Envoi en cours...' : 'Envoyer la demande'}
                </Button>
              </form>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
