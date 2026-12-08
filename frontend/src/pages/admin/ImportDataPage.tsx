import { FormEvent, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Download, Upload } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { AppDispatch } from '@/store';
import { useImportLeadsCsvMutation } from '@/store/api/contactsApi';
import { addToast } from '@/store/slices/uiSlice';
import { CsvImportReport } from '@/types/crm.types';

const SAMPLE_CSV = [
  'firstName;lastName;email;phone;isDecisionMaker;companyName;sector;size;channel',
  'Claire;Martin;claire.martin@exemple-retail.fr;+33612345678;true;Exemple Retail SAS;COMMERCE_ECOMMERCE;ETI;LINKEDIN_ADS',
  'Marc;Durand;marc.durand@industrie-test.fr;;false;Industrie Test;INDUSTRIE;PME;EMAIL_CAMPAIGN',
].join('\n');

export function ImportDataPage() {
  const dispatch = useDispatch<AppDispatch>();
  const [importCsv, { isLoading }] = useImportLeadsCsvMutation();

  const [file, setFile] = useState<File | null>(null);
  const [duplicateStrategy, setDuplicateStrategy] = useState<'skip' | 'update'>('skip');
  const [autoQualify, setAutoQualify] = useState(true);
  const [report, setReport] = useState<CsvImportReport | null>(null);

  const handleDownloadSample = () => {
    const blob = new Blob([SAMPLE_CSV], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'modele-import-leads-bloom.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!file) return;
    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await importCsv({
        formData,
        duplicateStrategy,
        autoQualify,
      }).unwrap();
      setReport(res.data);
      dispatch(
        addToast({
          title: 'Import CSV terminé',
          description: `${res.data.imported} importé(s), ${res.data.skippedDuplicates} doublon(s) ignoré(s).`,
          variant: 'success',
        })
      );
    } catch {
      dispatch(
        addToast({
          title: 'Erreur import CSV',
          description: 'Vérifiez le format du fichier CSV.',
          variant: 'destructive',
        })
      );
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        objectLabel="ADMINISTRATION / IMPORT"
        title="Import CSV & Dédoublonnage des Leads"
        description="Import structuré de prospects avec dédoublonnage email/SIRET et attribution Round-Robin."
        actions={
          <Button variant="outline" size="sm" onClick={handleDownloadSample}>
            <Download className="h-4 w-4" />
            Télécharger modèle CSV
          </Button>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2.5 text-[14.5px]">
            <span className="flex h-7 w-7 items-center justify-center rounded-[7px] bg-[#EAF0FF] text-[#254FBB]">
              <Upload className="h-4 w-4" />
            </span>
            Importer un fichier CSV
          </CardTitle>
          <CardDescription>
            Délimiteurs supportés automatiquement : point-virgule (;) ou virgule (,).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              type="file"
              accept=".csv,text/csv"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              required
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#51617A]">
                  Stratégie de dédoublonnage (email)
                </label>
                <select
                  value={duplicateStrategy}
                  onChange={(e) => setDuplicateStrategy(e.target.value as 'skip' | 'update')}
                  className="h-9 w-full rounded-[9px] border border-[#DFE6F0] bg-white px-3 text-[13px] text-[#172641]"
                >
                  <option value="skip">Ignorer les doublons existants (skip)</option>
                  <option value="update">Mettre à jour les fiches existantes (update)</option>
                </select>
              </div>

              <label className="flex items-center gap-2 pt-5 text-[13px] font-medium text-[#172641]">
                <input
                  type="checkbox"
                  checked={autoQualify}
                  onChange={(e) => setAutoQualify(e.target.checked)}
                />
                Qualifier & attribuer automatiquement (Round-Robin)
              </label>
            </div>

            <Button type="submit" disabled={isLoading || !file}>
              <Upload className="h-4 w-4" />
              {isLoading ? 'Import en cours...' : 'Lancer l’import CSV'}
            </Button>
          </form>
        </CardContent>
      </Card>

      {report && (
        <Card className="border-[#BBE5C8] bg-[#E8F7F0]/60">
          <CardHeader>
            <CardTitle>Rapport d’import</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex flex-wrap gap-3">
              <Badge variant="outline">Lignes analysées : {report.totalRows}</Badge>
              <Badge variant="success">Importés : {report.imported}</Badge>
              <Badge variant="info">Mis à jour : {report.updated}</Badge>
              <Badge variant="warning">Doublons ignorés : {report.skippedDuplicates}</Badge>
              <Badge variant={report.errors.length > 0 ? 'destructive' : 'secondary'}>
                Erreurs : {report.errors.length}
              </Badge>
            </div>

            {report.errors.length > 0 && (
              <div className="rounded border border-red-200 bg-white p-3 text-xs text-red-700">
                {report.errors.map((err, i) => (
                  <p key={i}>
                    Ligne {err.row} ({err.email ?? '—'}) : {err.reason}
                  </p>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
