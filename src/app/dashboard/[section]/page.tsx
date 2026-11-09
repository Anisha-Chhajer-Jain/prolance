import { notFound } from "next/navigation";

const sections: Record<string, { title: string; phase: number }> = {
  clients: { title: "Clients", phase: 3 },
  projects: { title: "Projects", phase: 4 },
  tasks: { title: "Tasks & Milestones", phase: 5 },
  deliverables: { title: "Deliverables", phase: 6 },
  payments: { title: "Payments", phase: 7 },
  reports: { title: "Reports", phase: 8 },
  settings: { title: "Settings", phase: 9 },
};

export function generateStaticParams() {
  return Object.keys(sections).map((section) => ({ section }));
}

export default async function DashboardSectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  const page = sections[section];

  if (!page) {
    notFound();
  }

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <p className="text-sm font-semibold text-violet-700">Workspace</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
        {page.title}
      </h1>
      <p className="mt-3 max-w-xl text-sm leading-6 text-slate-500">
        This section is planned for Phase {page.phase}. It will be enabled when
        that phase is implemented and connected to your account data.
      </p>
    </section>
  );
}
