# Épargne Coopérative — Documentation Complète

## 1. INSTALLATION

### Prérequis
- **Node.js** v18+ : https://nodejs.org
- **MySQL** 8.0+ : https://dev.mysql.com/downloads/
- **Git** : https://git-scm.com

### Installation rapide

```bash
# 1. Cloner le projet
git clone <repo-url> epargne-cooperative
cd epargne-cooperative

# 2. Installer les dépendances frontend
npm install

# 3. Installer les dépendances backend
cd apps/api && npm install && cd ../..

# 4. Configurer l'environnement
cp .env.example .env
# Éditer .env avec vos paramètres MySQL

# 5. Lancer MySQL avec Docker (optionnel)
docker-compose up -d mysql

# 6. Créer la base et exécuter les migrations
cd apps/api
npx prisma migrate dev --name init
npx prisma db seed
cd ../..

# 7. Lancer le backend
cd apps/api && npm run start:dev &

# 8. Lancer le frontend
npm run dev
# → http://localhost:5173
```

### Configuration MySQL manuelle (sans Docker)

```sql
-- Se connecter à MySQL
mysql -u root -p

-- Créer la base
CREATE DATABASE epargne_coop CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Créer un utilisateur
CREATE USER 'epargne'@'localhost' IDENTIFIED BY 'epargne_password';
GRANT ALL PRIVILEGES ON epargne_coop.* TO 'epargne'@'localhost';
FLUSH PRIVILEGES;
```

Puis dans `.env` :
```
DATABASE_URL="mysql://epargne:epargne_password@localhost:3306/epargne_coop"
```

### Comptes par défaut (après le seed)

| Identifiant | Mot de passe | Rôle |
|-------------|-------------|------|
| admin | admin123 | Super Admin |
| direction | dir123 | Direction |
| chef1 | chef123 | Chef d'Agence |
| agent1 | agent123 | Agent d'Agence |
| col1 | col123 | Collectrice |
| auditeur | aud123 | Auditeur |

---

## 2. ARCHITECTURE TECHNIQUE

```
epargne-cooperative/
├── src/                    # Frontend React (Vite + Tailwind)
│   ├── api.ts             # Client API (communication NestJS)
│   ├── services.ts        # Services localStorage (mode démo)
│   ├── context.tsx         # Auth + langue (i18n)
│   ├── i18n.ts            # Traductions FR/EN
│   ├── types.ts           # Types TypeScript + labels bilingues
│   ├── utils.ts           # Utilitaires (formatage, export, etc.)
│   ├── components/
│   │   ├── ui.tsx         # Composants UI réutilisables
│   │   └── layout.tsx     # Sidebar, Header, Footer
│   ├── pages/             # Pages de l'application
│   │   ├── Login.tsx
│   │   ├── Dashboard.tsx
│   │   ├── Users.tsx
│   │   ├── Agencies.tsx
│   │   ├── Booklets.tsx
│   │   ├── Savers.tsx
│   │   ├── Collections.tsx
│   │   ├── Withdrawals.tsx
│   │   ├── Operations.tsx
│   │   ├── Commissions.tsx
│   │   ├── DailyControl.tsx
│   │   ├── Reports.tsx
│   │   ├── AuditLog.tsx
│   │   └── Backup.tsx
│   ├── App.tsx
│   └── main.tsx
│
├── apps/
│   ├── api/               # Backend NestJS
│   │   ├── src/
│   │   │   ├── main.ts        # Point d'entrée
│   │   │   ├── app.module.ts  # Module racine
│   │   │   ├── prisma/        # Service Prisma
│   │   │   ├── auth/          # Auth JWT + Guards + Permissions
│   │   │   └── modules.ts     # Tous les modules métier
│   │   └── package.json
│   └── desktop/           # Electron (packaging .exe)
│       └── main.js
│
├── prisma/
│   ├── schema.prisma      # Modèle de données MySQL
│   └── seed.ts            # Données initiales
│
├── docs/                  # Documentation
├── docker-compose.yml     # MySQL + API en Docker
├── .env.example           # Variables d'environnement
└── package.json
```

---

## 3. MODÈLE DE DONNÉES

### Tables principales

| Table | Description |
|-------|-------------|
| `users` | Utilisateurs avec rôles (6 rôles) |
| `agencies` | Agences de la coopérative |
| `booklets` | Livrets/carnets numérotés (10 statuts) |
| `booklet_history` | Historique des changements de statut |
| `savers` | Épargnants |
| `operations` | Journal unique des opérations (7 types) |
| `commission_tiers` | Paliers de commission configurables |
| `commission_applications` | Suivi des commissions appliquées (anti-doublon) |
| `daily_controls` | Contrôle journalier des collectrices |
| `audit_logs` | Journal d'audit (traçabilité complète) |
| `backup_records` | Historique des sauvegardes |

### Règles fondamentales

1. **Le solde n'est jamais saisi** — il est calculé à partir des opérations VALIDATED
2. **Les montants sont en entiers** — FCFA sans décimales
3. **Aucune suppression physique** — les opérations financières sont annulées, pas supprimées
4. **Numéro de livret unique** — doublons bloqués
5. **Retrait bloqué si solde insuffisant**
6. **Commission appliquée une seule fois par période**

---

## 4. API ENDPOINTS

### Auth
- `POST /api/auth/login` — Connexion
- `POST /api/auth/logout` — Déconnexion

### Users
- `GET /api/users` — Liste (+ ?search=)
- `POST /api/users` — Créer
- `PUT /api/users/:id` — Modifier
- `PUT /api/users/:id/toggle-active` — Activer/désactiver
- `PUT /api/users/:id/reset-password` — Réinitialiser mot de passe

### Agencies
- `GET /api/agencies` — Liste
- `POST /api/agencies` — Créer
- `PUT /api/agencies/:id` — Modifier

### Booklets
- `GET /api/booklets` — Liste (+ ?status= &search=)
- `POST /api/booklets` — Ajouter un livret
- `POST /api/booklets/bulk` — Ajout en masse
- `PUT /api/booklets/:id/affect-agency` — Affecter à une agence
- `PUT /api/booklets/:id/affect-collectrice` — Affecter à une collectrice
- `PUT /api/booklets/:id/sell` — Vendre
- `PUT /api/booklets/:id/block` — Bloquer
- `PUT /api/booklets/:id/close` — Clôturer

### Savers
- `GET /api/savers` — Liste (+ ?search=)
- `GET /api/savers/:id` — Détail
- `GET /api/savers/:id/balance` — Solde calculé
- `GET /api/savers/:id/operations` — Historique
- `POST /api/savers` — Créer
- `PUT /api/savers/:id` — Modifier
- `PUT /api/savers/:id/block` — Bloquer

### Operations
- `GET /api/operations` — Journal (+ ?type= &status= &from= &to=)
- `POST /api/operations` — Créer (collecte, retrait, frais, etc.)
- `PUT /api/operations/:id/validate` — Valider
- `PUT /api/operations/:id/cancel` — Annuler (motif obligatoire)

### Commissions
- `GET /api/commissions/tiers` — Liste des paliers
- `POST /api/commissions/tiers` — Créer un palier
- `PUT /api/commissions/tiers/:id` — Modifier
- `POST /api/commissions/calculate` — Calculer une commission

### Daily Controls
- `GET /api/daily-controls` — Liste (+ ?date=)
- `POST /api/daily-controls` — Créer
- `PUT /api/daily-controls/:id/validate` — Valider
- `PUT /api/daily-controls/:id/close` — Clôturer

### Audit & Backup
- `GET /api/audit-logs` — Journal d'audit
- `POST /api/backup/create` — Créer une sauvegarde
- `GET /api/backup` — Historique des sauvegardes

### Reports
- `GET /api/reports/collectes` — Rapport des collectes
- `GET /api/reports/retraits` — Rapport des retraits
- `GET /api/reports/commissions` — Rapport des commissions
- `GET /api/reports/stock-livrets` — Stock de livrets
- `GET /api/reports/ecarts` — Rapport des écarts

### Dashboard
- `GET /api/dashboard/stats` — Statistiques

---

## 5. PASSER EN MODE API (production)

Le frontend fonctionne en **mode démo** (localStorage) par défaut. Pour passer en mode API :

1. Lancer le backend NestJS (voir section Installation)
2. Créer le fichier `.env` à la racine avec `VITE_API_URL=http://localhost:3000/api`
3. Remplacer les appels `svc.*` dans les pages par les fonctions `api*` de `src/api.ts`

Exemple de migration dans un composant :
```tsx
// Avant (mode démo) :
import * as svc from '../services';
const users = svc.getUsers();

// Après (mode API) :
import * as api from '../api';
const users = await api.apiGetUsers();
```

---

## 6. ELECTRON — PACKAGING .EXE

### Configuration

1. Installer Electron :
```bash
npm install -D electron electron-builder concurrently wait-on
```

2. Créer `apps/desktop/main.js` :
```javascript
const { app, BrowserWindow } = require('electron');
const path = require('path');

function createWindow() {
  const win = new BrowserWindow({
    width: 1280, height: 800,
    icon: path.join(__dirname, 'icon.png'),
    webPreferences: { nodeIntegration: false, contextIsolation: true },
  });
  // En dev : charger depuis Vite
  // En prod : charger le fichier build
  if (process.env.NODE_ENV === 'development') {
    win.loadURL('http://localhost:5173');
  } else {
    win.loadFile(path.join(__dirname, '../../dist/index.html'));
  }
}

app.whenReady().then(createWindow);
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
```

3. Ajouter dans `package.json` :
```json
{
  "main": "apps/desktop/main.js",
  "scripts": {
    "electron:dev": "concurrently \"npm run dev\" \"wait-on http://localhost:5173 && electron .\"",
    "electron:build": "npm run build && electron-builder --win",
    "electron:build:mac": "npm run build && electron-builder --mac"
  },
  "build": {
    "appId": "cm.stonenexus.epargne",
    "productName": "Épargne Coopérative",
    "directories": { "output": "release" },
    "win": { "target": "nsis", "icon": "public/icon.png" },
    "nsis": { "oneClick": false, "allowToChangeInstallationDirectory": true }
  }
}
```

4. Builder :
```bash
npm run electron:build
# → release/Épargne Coopérative Setup X.X.X.exe
```

---

## 7. DÉPLOIEMENT PRODUCTION

### Checklist

- [ ] Changer JWT_SECRET et JWT_REFRESH_SECRET (longs, aléatoires)
- [ ] Configurer MySQL en production (utilisateur dédié, mot de passe fort)
- [ ] Activer HTTPS (Nginx reverse proxy + Let's Encrypt)
- [ ] Configurer CORS (FRONTEND_URL en production)
- [ ] Désactiver Swagger (NODE_ENV=production)
- [ ] Configurer les sauvegardes automatiques MySQL (cron + mysqldump)
- [ ] Changer les mots de passe par défaut
- [ ] Tester les permissions par rôle

### Docker Compose production

```yaml
version: "3.8"
services:
  mysql:
    image: mysql:8.0
    restart: always
    environment:
      MYSQL_ROOT_PASSWORD: ${MYSQL_ROOT_PASSWORD}
      MYSQL_DATABASE: epargne_coop
    volumes:
      - mysql_data:/var/lib/mysql
      - ./backups:/backups
    command: --character-set-server=utf8mb4 --collation-server=utf8mb4_unicode_ci

  api:
    build: ./apps/api
    restart: always
    ports: ["3000:3000"]
    environment:
      DATABASE_URL: mysql://root:${MYSQL_ROOT_PASSWORD}@mysql:3306/epargne_coop
      JWT_SECRET: ${JWT_SECRET}
      NODE_ENV: production
    depends_on: [mysql]

  nginx:
    image: nginx:alpine
    restart: always
    ports: ["80:80", "443:443"]
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf
      - ./dist:/usr/share/nginx/html
    depends_on: [api]

volumes:
  mysql_data:
```

---

## 8. GUIDE UTILISATEUR

### Première connexion
1. Ouvrir l'application → Page de connexion
2. Utiliser le compte admin : `admin` / `admin123`
3. Changer immédiatement le mot de passe

### Créer une agence
1. Menu **Agences** → **Nouvelle agence**
2. Remplir nom, code, adresse, ville, téléphone
3. Valider

### Gérer les livrets
1. Menu **Livrets** → **Ajouter** (unitaire) ou **Ajout en masse**
2. Affecter à une agence, puis à une collectrice
3. Vendre à un épargnant

### Créer un épargnant
1. Menu **Épargnants** → **Nouvel épargnant**
2. Remplir les informations + sélectionner un livret disponible
3. Le livret passe automatiquement en statut "Vendu"

### Enregistrer une collecte
1. Menu **Collectes** → **Nouvelle collecte**
2. Sélectionner le livret → L'épargnant s'affiche automatiquement
3. Saisir le montant → Enregistrer
4. Un reçu est généré

### Effectuer un retrait
1. Menu **Retraits** → **Nouveau retrait**
2. Sélectionner le livret → Le solde s'affiche
3. Saisir le montant → La commission est calculée automatiquement
4. Confirmer

### Contrôle journalier
1. Menu **Contrôle journalier** → **Nouveau contrôle**
2. Sélectionner le collecteur et la date
3. Saisir le montant reversé à l'agence
4. L'écart est calculé automatiquement
5. Valider puis clôturer la journée

### Rapports et exports
1. Menu **Rapports** → Choisir le type de rapport
2. Configurer les filtres (dates, agence)
3. Aperçu → Export CSV ou Impression

### Sauvegardes
1. Menu **Sauvegardes** → **Sauvegarder**
2. Le fichier SQL est téléchargé
3. Pour restaurer : sélectionner un fichier de sauvegarde

### Changer la langue
- Cliquer sur le bouton **🌐 FR/EN** dans l'en-tête

---

*Powered by Stone Nexus — 674727292 / 690756918*
