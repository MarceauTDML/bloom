import { FormEvent, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Plus, Search } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useAuth } from '@/hooks/useAuth';
import { useDebounce } from '@/hooks/useDebounce';
import { AppDispatch } from '@/store';
import {
  useCreateUserMutation,
  useGetUsersQuery,
  useToggleUserActiveMutation,
  useUpdateUserRoleMutation,
} from '@/store/api/authApi';
import { addToast } from '@/store/slices/uiSlice';
import {
  Department,
  DEPARTMENT_LABELS,
  ROLE_LABELS,
  UserRole,
} from '@/types/enums.types';

const ROLES = Object.keys(ROLE_LABELS) as UserRole[];
const DEPARTMENTS = Object.keys(DEPARTMENT_LABELS) as Department[];

export function UsersRolesPage() {
  const dispatch = useDispatch<AppDispatch>();
  const { user: currentUser } = useAuth();
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 250);

  const { data, isLoading } = useGetUsersQuery({
    page: 1,
    limit: 50,
    search: debouncedSearch || undefined,
  });

  const [updateRole] = useUpdateUserRoleMutation();
  const [toggleActive] = useToggleUserActiveMutation();
  const [createUser, { isLoading: isCreating }] = useCreateUserMutation();

  const [openCreate, setOpenCreate] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('Bloom2026!');
  const [jobTitle, setJobTitle] = useState('');
  const [role, setRole] = useState<UserRole>('SALES');
  const [department, setDepartment] = useState<Department>('SALES');

  const handleRoleChange = async (userId: string, newRole: UserRole) => {
    try {
      await updateRole({ id: userId, role: newRole }).unwrap();
      dispatch(addToast({ title: 'Rôle RBAC mis à jour', variant: 'success' }));
    } catch {
      dispatch(addToast({ title: 'Erreur modification rôle', variant: 'destructive' }));
    }
  };

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await createUser({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim(),
        password,
        jobTitle: jobTitle.trim(),
        role,
        department,
      }).unwrap();
      setFirstName('');
      setLastName('');
      setEmail('');
      setJobTitle('');
      setOpenCreate(false);
      dispatch(addToast({ title: 'Collaborateur créé', variant: 'success' }));
    } catch {
      dispatch(addToast({ title: 'Erreur création collaborateur', variant: 'destructive' }));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        objectLabel="ADMINISTRATION / DIRECTION"
        title="Collaborateurs & Rôles"
        description="Gestion des profils RBAC (Direction, Commercial, Marketing, Delivery) et accès CRM."
        actions={
          <Button onClick={() => setOpenCreate(true)} className="h-10">
            <Plus className="h-4 w-4" />
            Nouveau collaborateur
          </Button>
        }
      />

      <Card className="overflow-hidden">
        <div className="border-b border-[#EDF1F7] px-5 py-4">
          <div className="relative w-full sm:w-[300px]">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#64738B]" />
            <Input
              placeholder="Rechercher un collaborateur..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
        </div>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Collaborateur</TableHead>
                <TableHead>Poste & Département</TableHead>
                <TableHead>Rôle RBAC</TableHead>
                <TableHead>Accès CRM</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-muted-foreground">
                    Chargement...
                  </TableCell>
                </TableRow>
              ) : (
                (data?.data ?? []).map((u) => {
                  const isSelf = u.id === currentUser?.id;
                  return (
                    <TableRow key={u.id}>
                      <TableCell>
                        <p className="font-bold text-[#172641]">
                          {u.firstName} {u.lastName}
                        </p>
                        <p className="text-xs text-[#64738B]">{u.email}</p>
                      </TableCell>
                      <TableCell className="text-xs">
                        <p className="font-semibold text-[#172641]">{u.jobTitle}</p>
                        <p className="text-[#64738B]">{DEPARTMENT_LABELS[u.department]}</p>
                      </TableCell>
                      <TableCell>
                        <select
                          aria-label={`Rôle de ${u.email}`}
                          value={u.role}
                          disabled={isSelf}
                          onChange={(e) => void handleRoleChange(u.id, e.target.value as UserRole)}
                          className="h-8 rounded-[8px] border border-[#DFE6F0] bg-white px-2.5 text-xs font-medium text-[#172641] disabled:opacity-50"
                        >
                          {ROLES.map((r) => (
                            <option key={r} value={r}>
                              {ROLE_LABELS[r]}
                            </option>
                          ))}
                        </select>
                      </TableCell>
                      <TableCell>
                        <Badge variant={u.isActive ? 'success' : 'secondary'}>
                          {u.isActive ? 'Actif' : 'Inactif / Hors CRM'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={isSelf}
                          onClick={() =>
                            void toggleActive({ id: u.id, isActive: !u.isActive })
                          }
                        >
                          {u.isActive ? 'Désactiver' : 'Activer'}
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={openCreate} onOpenChange={setOpenCreate}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Ajouter un collaborateur Bloom</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium">Prénom *</label>
                <Input value={firstName} onChange={(e) => setFirstName(e.target.value)} required />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium">Nom *</label>
                <Input value={lastName} onChange={(e) => setLastName(e.target.value)} required />
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium">Email *</label>
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium">Mot de passe initial *</label>
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium">Intitulé de poste *</label>
              <Input value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} required />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium">Rôle RBAC</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as UserRole)}
                  className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
                >
                  {ROLES.map((r) => (
                    <option key={r} value={r}>
                      {ROLE_LABELS[r]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium">Département</label>
                <select
                  value={department}
                  onChange={(e) => setDepartment(e.target.value as Department)}
                  className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
                >
                  {DEPARTMENTS.map((d) => (
                    <option key={d} value={d}>
                      {DEPARTMENT_LABELS[d]}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpenCreate(false)}>
                Annuler
              </Button>
              <Button type="submit" disabled={isCreating}>
                Créer
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
