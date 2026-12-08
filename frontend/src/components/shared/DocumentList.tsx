import { ChangeEvent, useRef, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Download, FileText, Upload } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { downloadAuthenticatedBlob } from '@/services/api.client';
import { AppDispatch } from '@/store';
import { useUploadDocumentMutation } from '@/store/api/companiesApi';
import { addToast } from '@/store/slices/uiSlice';
import { DocumentItem } from '@/types/crm.types';
import { formatDateFr } from '@/utils/date.util';

interface DocumentListProps {
  documents: DocumentItem[];
  companyId?: string;
  opportunityId?: string;
  projectId?: string;
}

export function DocumentList({
  documents,
  companyId,
  opportunityId,
  projectId,
}: DocumentListProps) {
  const dispatch = useDispatch<AppDispatch>();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [category, setCategory] = useState('CLIENT_BRIEF');
  const [uploadDocument, { isLoading }] = useUploadDocumentMutation();

  const handleFileSelected = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);
    formData.append('category', category);
    if (companyId) formData.append('companyId', companyId);
    if (opportunityId) formData.append('opportunityId', opportunityId);
    if (projectId) formData.append('projectId', projectId);

    try {
      await uploadDocument(formData).unwrap();
      dispatch(addToast({ title: 'Document déposé dans la GED', variant: 'success' }));
    } catch {
      dispatch(
        addToast({
          title: 'Échec upload',
          description: 'Vérifiez le format (PDF, image, Office, CSV) et la taille (< 10 Mo).',
          variant: 'destructive',
        })
      );
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-slate-50/80 p-3">
        <div className="flex items-center gap-2">
          <label htmlFor="doc-cat" className="text-xs font-medium text-muted-foreground">
            Catégorie :
          </label>
          <select
            id="doc-cat"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="h-8 rounded-md border border-input bg-background px-2 text-xs"
          >
            <option value="CLIENT_BRIEF">Brief client</option>
            <option value="QUOTE_PDF">Devis PDF</option>
            <option value="CAMPAIGN_REPORT">Rapport campagne</option>
            <option value="CONTRACT">Contrat</option>
            <option value="OTHER">Autre pièce</option>
          </select>
        </div>

        <div>
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            onChange={handleFileSelected}
          />
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={isLoading}
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="h-4 w-4" />
            {isLoading ? 'Envoi...' : 'Ajouter un document'}
          </Button>
        </div>
      </div>

      {documents.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">
          Aucun document déposé pour cette fiche.
        </p>
      ) : (
        <div className="divide-y rounded-lg border">
          {documents.map((doc) => (
            <div key={doc.id} className="flex items-center justify-between gap-4 p-3">
              <div className="flex items-center gap-3 min-w-0">
                <FileText className="h-5 w-5 shrink-0 text-emerald-700" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-900">{doc.fileName}</p>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Badge variant="outline">{doc.category}</Badge>
                    <span>{Math.max(1, Math.round(doc.fileSize / 1024))} Ko</span>
                    <span>• {formatDateFr(doc.createdAt)}</span>
                  </div>
                </div>
              </div>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => downloadAuthenticatedBlob(`/documents/${doc.id}/download`, doc.fileName)}
              >
                <Download className="h-4 w-4" />
                Télécharger
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
