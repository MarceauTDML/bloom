import { FormEvent, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Briefcase, ExternalLink, Megaphone, Moon, Shield, Sparkles, Sun, Wrench } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/hooks/useAuth';
import { AppDispatch, RootState } from '@/store';
import { useLoginMutation } from '@/store/api/authApi';
import { setCredentials } from '@/store/slices/authSlice';
import { addToast, toggleTheme } from '@/store/slices/uiSlice';
import { toggleThemeWithCircle } from '@/utils/themeTransition';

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
  const theme = useSelector((state: RootState) => state.ui.theme);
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
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-[#F3F6FB] p-4">
      <button
        type="button"
        onClick={(e) => toggleThemeWithCircle(e, () => dispatch(toggleTheme()))}
        aria-label={theme === 'dark' ? 'Passer en mode clair' : 'Passer en mode sombre'}
        className="fixed right-5 top-5 inline-flex h-9 items-center gap-2 rounded-[9px] border border-[#DFE6F0] bg-white px-3 text-xs font-semibold text-[#172641] shadow-2xs transition hover:bg-[#EAF0FF] hover:text-[#254FBB]"
      >
        {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        <span>{theme === 'dark' ? 'Mode clair' : 'Mode sombre'}</span>
      </button>

      <div className="w-full max-w-[440px] space-y-6">
        <div className="flex flex-col items-center text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-[13px] bg-[#192D55] shadow-md">
            <Sparkles className="h-6 w-6 text-[#A8D5F5]" />
          </div>
          <h1 className="text-[26px] font-bold tracking-tight text-[#172641]">Bloom CRM</h1>
          <p className="mt-1 text-[13px] text-[#51617A]">
            Plateforme de pilotage — Agence Digitale B2B
          </p>
        </div>

        <Card className="rounded-[15px] border-[#DFE6F0] shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-[16px]">Connexion à votre espace</CardTitle>
            <CardDescription>Authentification sécurisée JWT &amp; rôles RBAC</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#51617A]">Email professionnel</label>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#51617A]">Mot de passe</label>
                <Input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
              <Button type="submit" className="h-10 w-full" disabled={isLoading}>
                {isLoading ? 'Connexion...' : 'Se connecter'}
              </Button>
            </form>

            <div className="space-y-2.5 border-t border-[#EDF1F7] pt-4">
              <p className="text-[11px] font-bold uppercase tracking-[0.05em] text-[#64738B]">
                Accès rapide — Mode Démo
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
                      className="h-9 justify-start gap-2 text-xs"
                    >
                      <Icon className="h-3.5 w-3.5 text-[#254FBB]" />
                      <span className="truncate">{acc.label}</span>
                    </Button>
                  );
                })}
              </div>
            </div>

            <div className="border-t border-[#EDF1F7] pt-3 text-center">
              <Link
                to="/capture-lead"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#254FBB] hover:underline"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Ouvrir le formulaire public de capture de leads
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
