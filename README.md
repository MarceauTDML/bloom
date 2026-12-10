<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./frontend/public/bloom-logo-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="./frontend/public/bloom-logo-light.png" />
    <img src="./frontend/public/bloom-logo-light.png" alt="Bloom CRM" height="64" />
  </picture>
</p>

<p align="center">
  <strong>Plateforme CRM B2B full-stack pour l'agence digitale Bloom</strong><br />
  Pilotage exécutif • Acquisition &amp; Pipeline • Clients 360° • Delivery &amp; Fidélisation • Social &amp; Ads • Assistant IA Mistral
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-18+-61DAFB?style=flat-square&logo=react&logoColor=111729" alt="React" />
  <img src="https://img.shields.io/badge/TypeScript-Strict-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Node.js-20+-339933?style=flat-square&logo=node.js&logoColor=white" alt="Node.js" />
  <img src="https://img.shields.io/badge/Prisma-PostgreSQL%2016-2D3748?style=flat-square&logo=prisma&logoColor=white" alt="Prisma PostgreSQL" />
  <img src="https://img.shields.io/badge/Mistral%20AI-Assistant%20RBAC-2861E6?style=flat-square" alt="Mistral AI" />
</p>

---

## Aperçu fonctionnel

**Bloom CRM** centralise l'ensemble du cycle de vie client de l'agence digitale B2B **Bloom**, de la capture d'un lead jusqu'à la livraison projet, au support SLA, au renouvellement des contrats et au pilotage des campagnes Social & Ads.

### Modules principaux
- **Tableau de bord (`Pilotage`)** : 4 indicateurs clés temps réel (*CA signé*, *Pipeline actif*, *Taux de charge équipe*, *MRR*), bloc *Priorités du jour* (*Alertes & blocages* + *Checklist interactive*), graphique *Carnet de commandes vs capacité (200 k€)* sur 3 mois et *Santé des projets actifs*.
- **Acquisition (`Demandes entrantes`)** : onglets *À traiter / Convertis / Archivés*, qualification MQL → SQL avec attribution automatique **Round-Robin**, création rapide de prospect et formulaire public de capture (`/capture-lead`).
- **Clients & Contacts (`Fiche entreprise 360°`)** : annuaire unifié entreprises + interlocuteur principal, CA total & MRR TMA récurrent, création d'opportunité et archivage logique ; fiche entreprise à 6 cartes (*Chiffres clés*, *Interlocuteurs*, *Informations*, *Projets & contrats actifs*, *Opportunités & devis*, *Fil d'activité & notes*).
- **Ventes (`Pipeline commercial`)** : vue **Kanban** 5 colonnes avec glisser-déposer (*Prospection*, *Demande de proposition*, *Devis envoyé / Négociation*, *Gagné*, *Perdu*) + vue **Liste**, modale *Détail de l'opportunité*, génération de devis PDF avec relance J+7, et transition transactionnelle `WON → Projet (HANDOVER_PENDING)`.
- **Social & Ads Clients** : 5 dossiers clients consolidés (`CLI-001` à `CLI-005`), 15 publications en mode simulation (création brouillon / programmation simulée), 25 campagnes publicitaires (20 mesurées + 5 programmées), rapports pré-rédigés et onglet *Liens & Staging*.
- **Delivery & Fidélisation** : validation du handover projet, suivi de production, tickets support avec SLA, gestion des contrats récurrents avec alertes automatiques **J-60**, bilans PDF et renouvellement en 1 clic.
- **Administration & Sécurité** : gestion des utilisateurs et rôles RBAC (`ADMIN`, `SALES`, `MARKETING`, `DELIVERY`), import CSV de leads avec dédoublonnage email/SIRET, et journal d'audit horodaté.

### Expérience utilisateur & IA
- **Assistant Bloom IA (API Mistral)** : chatbot flottant connecté à `mistral-small-latest`, en lecture seule, filtré selon le rôle RBAC connecté, avec injection temps réel des 23 KPIs + recherche contextuelle par mots-clés, rendu **Markdown sécurisé** (titres, listes, tableaux GFM, code) et garde-fous hors-sujet / anti-prompt injection.
- **Visite guidée interactive (Spotlight)** : tutoriel en 6 étapes personnalisé pour chaque rôle, relançable à tout moment depuis l'icône `?` ou le menu profil.
- **Mode clair & Mode sombre** : bascule instantanée avec animation circulaire, persistance `localStorage` sans flash au chargement, et logos adaptés automatiquement.

---

## Architecture technique

```text
bloom/
├── backend/                 # API REST Node.js 20+, Express, TypeScript strict, Prisma ORM
│   ├── prisma/              # Schéma PostgreSQL + script de seed (jeu CSV unifié)
│   ├── src/
│   │   ├── api/             # Modules 5 couches (routes, validators, controllers, services, repo)
│   │   │   ├── assistant/   # Chatbot Mistral IA, contexte RBAC & recherche mots-clés
│   │   │   ├── dashboard/   # Agrégats Tableau de bord & référentiel des 23 KPIs
│   │   │   ├── social/      # Module Social & Ads (5 dossiers, publications, campagnes, staging)
│   │   │   └── ...          # auth, users, companies, contacts, opportunities, quotes, projects, tickets, contracts
│   │   ├── config/          # Validation env (Zod), Prisma, logger Pino
│   │   ├── jobs/            # Automatisations (relances devis J+7, alertes contrats J-60)
│   │   └── middlewares/     # JWT, RBAC, audit logs, rate limiting, validation Zod
│   └── __tests__/           # Suite de tests Vitest + Supertest (7 fichiers / 25 tests)
├── frontend/                # SPA React 18+, TypeScript, Vite, Tailwind CSS, Shadcn/UI, Redux Toolkit / RTK Query
│   ├── public/              # Logos Bloom (clair/foncé, monogramme), favicon, visuels Social & Ads, .htaccess
│   └── src/
│       ├── components/      # Layout (Sidebar, Header), Pipeline, Shared (AssistantChatbot, ChatMarkdown, OnboardingTutorial, BloomLogo)
│       ├── pages/           # Dashboard, Acquisition, CRM, Sales, Social, Delivery, Retention, Admin, Auth
│       └── store/           # Slices Redux (auth, ui/thème) & endpoints RTK Query
└── docker-compose.yml       # Orchestration locale PostgreSQL 16 + Adminer
```

---

## Installation & démarrage local

### Prérequis
- **Node.js 20+** et **npm**
- **PostgreSQL 16** (ou **Docker Desktop**)
- *(Optionnel pour le chatbot)* Une clé API **Mistral AI** (`MISTRAL_API_KEY`)

### 1. Variables d'environnement
```bash
cp .env.example .env
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```
Renseignez `MISTRAL_API_KEY` dans `backend/.env` pour activer **Assistant Bloom IA**.

### 2. Base de données PostgreSQL
```bash
docker compose up -d postgres adminer
```

### 3. Backend (API + Seed)
```bash
cd backend
npm install
npx prisma generate
npx prisma db push
npm run prisma:seed
npm run dev
```
L'API est disponible sur `http://localhost:4000/api/v1` (healthcheck : `/api/v1/health`).

### 4. Frontend (Vite)
```bash
cd frontend
npm install
npm run dev
```
L'interface est accessible sur `http://localhost:5173`.

---

## Comptes de démonstration

Mot de passe commun pour tous les comptes démo : **`Bloom2026!`** *(des boutons de connexion rapide sont disponibles sur la page `/login`)*.

| Profil | Rôle RBAC | Email | Périmètre principal |
| :--- | :--- | :--- | :--- |
| **Direction Générale** | `ADMIN` | `user01@bloom-demo.example` | Accès complet (Pilotage, Ventes, Social & Ads, Admin, Audit) |
| **Commercial** | `SALES` | `user02@bloom-demo.example` | Demandes entrantes, Clients & Contacts, Pipeline, Devis, Contrats |
| **Chargé Marketing Digital** | `MARKETING` | `user04@bloom-demo.example` | Acquisition, Campagnes, Social & Ads, Import CSV |
| **Chef de Projet Digital** | `DELIVERY` | `user05@bloom-demo.example` | Handover projets, Production, Tickets SLA, Fiches Clients |

---

## Tests & qualité

```bash
# Backend : typage strict + tests d'intégration (7 suites / 25 tests) + build
cd backend
npm run typecheck
npm test
npm run build

# Frontend : typage strict + build de production Vite
cd frontend
npm run typecheck
npm run build
```

---

## Déploiement en production (o2switch / cPanel)

1. **Base PostgreSQL** : créer la base et l'utilisateur dans cPanel, puis configurer `DATABASE_URL` dans le `.env` du backend (modèle fourni dans `backend/.env.production.example`).
2. **Backend Node.js** (*Setup Node.js App*, Node 20+, startup file `dist/server.js`) :
   - Renseigner les secrets JWT, `CORS_ORIGIN`, `FRONTEND_URL`, `MISTRAL_API_KEY` et `MISTRAL_MODEL="mistral-small-latest"`.
   - Exécuter `npm install && npx prisma generate && npx prisma db push && npm run build` (puis `SEED_FORCE=true npx tsx prisma/seed.ts` à la première mise en ligne) et redémarrer l'application Node.js.
3. **Frontend statique** :
   - Renseigner `VITE_API_URL` dans `frontend/.env.production`, compiler avec `npm run build` puis déployer le contenu de `frontend/dist/` avec le fichier `.htaccess` SPA fourni dans `frontend/public/.htaccess`.
