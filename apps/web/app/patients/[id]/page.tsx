import { PATIENTS } from "@/lib/fixtures";
import { prisma } from "@/lib/prisma";
import { buildBriefing, buildRecordDraft, buildSchedule } from "@/lib/engine-core";
import { getRole } from "@/lib/roles";
import PatientWorkspace from "@/components/PatientWorkspace";

export const dynamic = "force-dynamic";

export default async function PatientPage({ params }: { params: { id: string } }) {
  const ctx = PATIENTS.find((p) => p.patient.id === params.id);
  if (!ctx) {
    return <div className="rounded-xl border border-line bg-surface p-6 text-sm text-muted">患者が見つかりません。</div>;
  }

  const role = getRole();
  const briefing = buildBriefing(ctx);
  const schedule = buildSchedule(ctx);
  const draft = buildRecordDraft(ctx);
  const notes = await prisma.note.findMany({
    where: { patientId: ctx.patient.id },
    orderBy: { createdAt: "desc" },
    include: { versions: true },
  });

  const noteRows = notes.map((n) => ({
    id: n.id,
    signedBy: n.signedBy,
    createdAt: n.createdAt.toISOString(),
    versions: n.versions.length,
  }));

  return (
    <PatientWorkspace
      patient={ctx}
      briefing={briefing}
      schedule={schedule}
      draft={draft}
      notes={noteRows}
      role={role}
    />
  );
}
