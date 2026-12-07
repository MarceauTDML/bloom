# Bloom CRM

Plateforme CRM B2B sur-mesure pour l'agence digitale **Bloom** (38 collaborateurs, 80 entreprises clientes actives, ~3 600 000 € HT de CA annuel).

## Architecture

- **Backend (`backend/`)** : Node.js 20+, Express, TypeScript (`strict: true`), Prisma ORM, PostgreSQL 16, architecture 5 couches (`routes`, `validators`, `controllers`, `services`, `repo`).
- **Frontend (`frontend/`)** : React 18+, TypeScript, Vite, Tailwind CSS, Shadcn/UI, Redux Toolkit / RTK Query.
- **Infrastructure** : Orchestration Docker Compose (`postgres`, `adminer`, `backend`, `frontend`).

## Démarrage rapide (Base de données & Backend en local)

1. Copier les fichiers d'environnement :
   ```bash
   cp .env.example .env
   cp backend/.env.example backend/.env
   ```
2. Démarrer PostgreSQL et Adminer :
   ```bash
   docker compose up -d postgres adminer
   ```
3. Installer les dépendances et initialiser la base :
   ```bash
   cd backend
   npm install
   npx prisma generate
   npx prisma db push
   npm run prisma:seed
   npm run dev
   ```

## Comptes de démonstration (Mot de passe : `Bloom2026!`)

| Profil | Rôle RBAC | Email |
| :--- | :--- | :--- |
| Direction (CEO / Manager) | `ADMIN` | `admin@bloom-agency.fr` |
| Commercial Senior | `SALES` | `commercial@bloom-agency.fr` |
| Responsable Acquisition | `MARKETING` | `marketing@bloom-agency.fr` |
| Chef de Projet Digital | `DELIVERY` | `delivery@bloom-agency.fr` |

## Scripts Prisma utiles (`backend/`)

- `npm run prisma:generate` : Génère le client Prisma.
- `npm run prisma:migrate` : Crée et applique une migration.
- `npm run prisma:push` : Synchronise le schéma sans migration.
- `npm run prisma:seed` : Exécute le script de seed idempotent.
- `npm run prisma:studio` : Ouvre Prisma Studio.
- `npm run typecheck` : Vérifie le typage TypeScript strict (`src/` et `prisma/seed.ts`).
