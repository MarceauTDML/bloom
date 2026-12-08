import { FormEvent, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Briefcase, ExternalLink, Megaphone, Shield, Sparkles, Wrench } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/hooks/useAuth';
import { AppDispatch } from '@/store';
import { useLoginMutation } from '@/store/api/authApi';
import { setCredentials } from '@/store/slices/authSlice';
import { addToast } from '@/store/slices/uiSlice';

const DEMO_ACCOUNTS = [
  {
    label: 'Connexion Direction',
    role: 'ADMIN',
    email: 'user01@bloom-demo.example',
    icon: Shield,
  },
  {
    label: 'Connexion Commercial',
    role: 'SALES',
    email: 'user02@bloom-demo.example',
    icon: Briefcase,
  },
  {
    label: 'Connexion Marketing',
    role: 'MARKETING',
    email: 'user04@bloom-demo.example',
    icon: Megaphone,
  },
  {
    label: 'Connexion Chef de Projet',
    role: 'DELIVERY',
    email: 'user05@bloom-demo.example',
    icon: Wrench,
  },
] as const;

export function LoginPage() {
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();
  const { isAuthenticated } = useAuth();
  const [login, { isLoading }] = useLoginMutation();

  const [email, setEmail] = useState('user01@bloom-demo.example');
  const [password, setPassword] = useState('Bloom2026!');

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const executeLogin = async (targetEmail: string, targetPassword: string) => {
    try {
      const res = await login({ email: targetEmail, password: targetPassword }).unwrap();
      dispatch(setCredentials(res.data));
      dispatch(
        addToast({
          title: `Bienvenue ${res.data.user.firstName}`,
          description: `Connecté en tant que ${res.data.user.jobTitle}.`,
          variant: 'success',
        })
      );
      navigate('/dashboard');
    } catch {
      dispatch(
        addToast({
          title: 'Échec de connexion',
          description: 'Vérifiez vos identifiants ou la disponibilité du serveur backend.',
          variant: 'destructive',
        })
      );
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await executeLogin(email, password);
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-[#032D60] via-[#014486] to-[#0176D3] p-4">
      <div className="w-full max-w-md space-y-5">
        <div className="flex flex-col items-center text-center text-white">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-white/15 backdrop-blur-xs shadow-lg">
            <Sparkles className="h-6 w-6 text-white" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Bloom CRM</h1>
          <p className="mt-1 text-sm text-sky-100">
            Agence Digitale B2B — Lightning Console
          </p>
        </div>

        <Card className="border-white/20 shadow-2xl">
          <CardHeader>
            <CardTitle>Connexion à l'espace collaborateur</CardTitle>
            <CardDescription>Authentification sécurisée JWT & RBAC</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-medium">Email professionnel</label>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium">Mot de passe</label>
                <Input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? 'Connexion...' : 'Se connecter'}
              </Button>
            </form>

            <div className="space-y-2 border-t pt-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Accès rapide — Mode Démo Soutenance
              </p>
              <div className="grid grid-cols-2 gap-2">
                {DEMO_ACCOUNTS.map((acc) => {
                  const Icon = acc.icon;
                  return (
                    <Button
                      key={acc.email}
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isLoading}
                      onClick={() => executeLogin(acc.email, 'Bloom2026!')}
                      className="justify-start gap-2 text-xs"
                    >
                      <Icon className="h-3.5 w-3.5 text-emerald-700" />
                      <span className="truncate">{acc.label}</span>
                    </Button>
                  );
                })}
              </div>
            </div>

            <div className="border-t pt-3 text-center">
              <Link
                to="/capture-lead"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 hover:underline"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Ouvrir le formulaire public de capture de leads (Site Vitrine)
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
