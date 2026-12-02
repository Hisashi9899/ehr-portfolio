import { prisma } from "./prisma";
import { PATIENTS } from "./fixtures";

// デモ用の決定的なシード。スクリプトとAPIの両方から使う。
export async function seedDatabase(): Promise<number> {
  await prisma.mar.deleteMany();
  await prisma.order.deleteMany();
  await prisma.vital.deleteMany();
  await prisma.event.deleteMany();
  await prisma.noteVersion.deleteMany();
  await prisma.note.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.patient.deleteMany();

  for (const p of PATIENTS) {
    await prisma.patient.create({
      data: {
        id: p.patient.id,
        name: p.patient.name,
        age: p.patient.age,
        sex: p.patient.sex,
        admitReason: p.patient.admit_reason,
        daysSinceAdmit: p.patient.days_since_admit,
        vitals: { create: p.vitals.map((v) => ({ ...v })) },
        orders: {
          create: p.orders.map((o) => ({
            name: o.name,
            dose: o.dose,
            times: o.times,
            highRisk: o.high_risk,
            isNew: o.new,
            isChanged: o.changed,
            isStopped: o.stopped,
          })),
        },
        mar: { create: p.mar.map((m) => ({ ...m, by: m.by || null, time: m.time || null })) },
        events: { create: p.events.map((e) => ({ ...e })) },
      },
    });
  }

  return PATIENTS.length;
}
