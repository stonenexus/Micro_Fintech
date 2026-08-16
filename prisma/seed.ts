// ============================================
// Prisma Seed — Données initiales
// Usage: npx prisma db seed
// ============================================
import { PrismaClient, UserRole, BookletStatus, SaverStatus, OperationType, OperationDirection, OperationStatus, CommissionType } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Début du seed...');

  // --- Agences ---
  const agencies = await Promise.all([
    prisma.agency.create({ data: { name: 'Agence Douala Centre', code: 'DLC-001', address: '35 Rue Joss, Douala', phone: '699112233', city: 'Douala' } }),
    prisma.agency.create({ data: { name: 'Agence Yaoundé Centre', code: 'YDE-001', address: '12 Ave Kennedy, Yaoundé', phone: '699445566', city: 'Yaoundé' } }),
    prisma.agency.create({ data: { name: 'Agence Bafoussam', code: 'BAF-001', address: '8 Rue du Marché, Bafoussam', phone: '699778899', city: 'Bafoussam' } }),
  ]);

  // --- Utilisateurs ---
  const passwordHash = await bcrypt.hash('admin123', 10);
  const chefHash = await bcrypt.hash('chef123', 10);
  const agentHash = await bcrypt.hash('agent123', 10);
  const colHash = await bcrypt.hash('col123', 10);
  const dirHash = await bcrypt.hash('dir123', 10);
  const audHash = await bcrypt.hash('aud123', 10);

  const users = await Promise.all([
    prisma.user.create({ data: { username: 'admin', password: passwordHash, firstName: 'Super', lastName: 'Admin', email: 'admin@epargne.cm', phone: '690000001', role: UserRole.SUPER_ADMIN } }),
    prisma.user.create({ data: { username: 'direction', password: dirHash, firstName: 'Marie', lastName: 'Nkoulou', email: 'direction@epargne.cm', phone: '690000002', role: UserRole.DIRECTION } }),
    prisma.user.create({ data: { username: 'chef1', password: chefHash, firstName: 'Paul', lastName: 'Mbarga', email: 'chef1@epargne.cm', phone: '690000003', role: UserRole.CHEF_AGENCE, agencyId: agencies[0].id } }),
    prisma.user.create({ data: { username: 'chef2', password: chefHash, firstName: 'Jeanne', lastName: 'Fotso', email: 'chef2@epargne.cm', phone: '690000004', role: UserRole.CHEF_AGENCE, agencyId: agencies[1].id } }),
    prisma.user.create({ data: { username: 'agent1', password: agentHash, firstName: 'Alain', lastName: 'Ngassa', email: 'agent1@epargne.cm', phone: '690000005', role: UserRole.AGENT_AGENCE, agencyId: agencies[0].id } }),
    prisma.user.create({ data: { username: 'agent2', password: agentHash, firstName: 'Brigitte', lastName: 'Kamga', email: 'agent2@epargne.cm', phone: '690000006', role: UserRole.AGENT_AGENCE, agencyId: agencies[1].id } }),
    prisma.user.create({ data: { username: 'col1', password: colHash, firstName: 'Chantal', lastName: 'Belo', email: 'col1@epargne.cm', phone: '690000007', role: UserRole.COLLECTRICE, agencyId: agencies[0].id } }),
    prisma.user.create({ data: { username: 'col2', password: colHash, firstName: 'Denise', lastName: 'Effa', email: 'col2@epargne.cm', phone: '690000008', role: UserRole.COLLECTRICE, agencyId: agencies[0].id } }),
    prisma.user.create({ data: { username: 'col3', password: colHash, firstName: 'Eveline', lastName: 'Guingan', email: 'col3@epargne.cm', phone: '690000009', role: UserRole.COLLECTRICE, agencyId: agencies[1].id } }),
    prisma.user.create({ data: { username: 'auditeur', password: audHash, firstName: 'Félix', lastName: 'Happi', email: 'auditeur@epargne.cm', phone: '690000010', role: UserRole.AUDITEUR } }),
  ]);

  // --- Livrets ---
  const firstNames = ['Amadou','Blandine','Célestin','Divine','Emmanuel','Fatoumata','Ghislain','Hortense'];
  const lastNames = ['Ndongo','Penda','Rostand','Simo','Tchinda','Umba','Voundi','Wanko'];

  const booklets = [];
  const savers = [];
  const today = new Date(); today.setHours(0,0,0,0);

  for (let i = 1; i <= 20; i++) {
    const num = `LIV-2026-${String(i).padStart(4, '0')}`;
    const isSold = i >= 11 && i <= 18;
    const bk = await prisma.booklet.create({
      data: {
        number: num,
        status: isSold ? BookletStatus.VENDU : BookletStatus.EN_STOCK,
        agencyId: i <= 10 ? agencies[i % 2 === 0 ? 1 : 0].id : agencies[i % 2 === 0 ? 1 : 0].id,
        collectriceId: isSold ? users[6 + (i % 3)].id : null,
        soldAt: isSold ? new Date() : null,
      },
    });
    booklets.push(bk);

    if (isSold) {
      const idx = i - 11;
      const sv = await prisma.saver.create({
        data: {
          firstName: firstNames[idx], lastName: lastNames[idx],
          phone: `69500${String(idx + 1).padStart(4, '0')}`,
          address: `Quartier ${idx + 1}, Douala`,
          cni: `CNI-${String(idx + 1).padStart(6, '0')}`,
          bookletId: bk.id,
          agencyId: agencies[idx % 2 === 0 ? 0 : 1].id,
          collectriceId: users[6 + (idx % 3)].id,
          status: SaverStatus.ACTIF,
        },
      });
      savers.push(sv);
    }
  }

  // --- Opérations ---
  for (let i = 0; i < savers.length; i++) {
    const sv = savers[i];
    const bk = booklets[i + 10];
    const collectrice = users[6 + (i % 3)];
    // 5 collectes
    for (let j = 1; j <= 5; j++) {
      const ref = `COL-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2,7).toUpperCase()}`;
      await prisma.operation.create({
        data: { reference: ref, saverId: sv.id, bookletId: bk.id, agencyId: sv.agencyId, collectriceId: collectrice.id, type: OperationType.COLLECTE, amount: j * 5000, direction: OperationDirection.IN, operationDate: today, status: OperationStatus.VALIDATED, createdBy: collectrice.id, validatedBy: users[2].id },
      });
    }
    // 2 retraits
    for (let j = 1; j <= 2; j++) {
      const ref = `RET-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2,7).toUpperCase()}`;
      await prisma.operation.create({
        data: { reference: ref, saverId: sv.id, bookletId: bk.id, agencyId: sv.agencyId, type: OperationType.RETRAIT, amount: j * 3000, direction: OperationDirection.OUT, operationDate: today, status: OperationStatus.VALIDATED, createdBy: users[4].id, validatedBy: users[2].id },
      });
    }
    // Frais de carnet
    await prisma.operation.create({
      data: { reference: `FRA-${Date.now().toString(36).toUpperCase()}`, saverId: sv.id, bookletId: bk.id, agencyId: sv.agencyId, type: OperationType.FRAIS_CARNET, amount: 500, direction: OperationDirection.OUT, operationDate: today, status: OperationStatus.VALIDATED, createdBy: users[4].id, validatedBy: users[2].id },
    });
  }

  // --- Paliers de commission ---
  await prisma.commissionTier.createMany({ data: [
    { type: CommissionType.COMMISSION_MENSUELLE, minAmount: 0, maxAmount: 49999, rate: 1.0 },
    { type: CommissionType.COMMISSION_MENSUELLE, minAmount: 50000, maxAmount: 99999, rate: 1.5 },
    { type: CommissionType.COMMISSION_MENSUELLE, minAmount: 100000, maxAmount: 199999, rate: 2.0 },
    { type: CommissionType.COMMISSION_MENSUELLE, minAmount: 200000, maxAmount: null, rate: 2.5 },
    { type: CommissionType.COMMISSION_RETRAIT, minAmount: 0, maxAmount: null, rate: 1.0 },
    { type: CommissionType.FRAIS_CARNET, minAmount: 0, maxAmount: null, rate: 0 },
  ] });

  // --- Audit log initial ---
  await prisma.auditLog.create({ data: { userId: users[0].id, action: 'SEED_DATA', module: 'SYSTEM', newValue: 'Initialisation des données', ipAddress: '127.0.0.1' } });

  console.log('✅ Seed terminé avec succès !');
  console.log(`   - ${agencies.length} agences`);
  console.log(`   - ${users.length} utilisateurs`);
  console.log(`   - ${booklets.length} livrets`);
  console.log(`   - ${savers.length} épargnants`);
  console.log(`   - 6 paliers de commission`);
  console.log('   - Compte admin: admin / admin123');
}

main()
  .catch(e => { console.error('❌ Erreur seed:', e); process.exit(1); })
  .finally(() => prisma.$disconnect());
