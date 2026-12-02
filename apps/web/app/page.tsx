import { prisma } from "@/lib/prisma";
import { PATIENTS } from "@/lib/fixtures";
import { buildBriefing } from "@/lib/engine-core";
import PatientList, { type PatientRow } from "@/components/PatientList";

export const dynamic = "force-dynamic";

export default async function Home() {
  const patients = await prisma.patient.findMany({ orderBy: { id: "asc" } });
  const byId = new Map(PATIENTS.map((p) => [p.patient.id, p]));

  const rows: PatientRow[] = patients.map((p) => {
    const ctx = byId.get(p.id);
    const b = ctx ? buildBriefing(ctx) : null;
    return {
      id: p.id,
      name: p.name,
      age: p.age,
      sex: p.sex,
      reason: p.admitReason,
      days: p.daysSinceAdmit,
      stability: b?.stability ?? "stable",
      flags: b ? b.flags.map((f) => ({ code: f.code, severity: f.severity, text: f.text })) : [],
    };
  });

  return <PatientList rows={rows} />;
}
