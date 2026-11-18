"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type Props = {
  projectStatus: { status: string; count: number }[];
  monthEarnings: { month: string; earnings: number }[];
  projectPayments: { title: string; received: number; outstanding: number }[];
};

const colors = ["#8b5cf6", "#6366f1", "#f59e0b", "#10b981", "#94a3b8"];
const currency = (amount: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(amount);

export default function DashboardCharts({ projectStatus, monthEarnings, projectPayments }: Props) {
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="font-semibold text-slate-900">Monthly earnings</h2>
        <p className="mt-1 text-xs text-slate-500">Manually recorded payments over the last six months.</p>
        <div className="mt-4 h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthEarnings} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid stroke="#eef0f5" vertical={false} />
              <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: "#94a3b8", fontSize: 12 }} />
              <YAxis axisLine={false} tickLine={false} tick={{ fill: "#94a3b8", fontSize: 11 }} tickFormatter={currency} width={55} />
              <Tooltip formatter={(value) => currency(Number(value))} contentStyle={{ borderRadius: 12, borderColor: "#e2e8f0" }} />
              <Bar dataKey="earnings" name="Received" fill="#8b5cf6" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="font-semibold text-slate-900">Project status</h2>
        <p className="mt-1 text-xs text-slate-500">Distribution of your projects by current status.</p>
        {projectStatus.length ? (
          <div className="mt-4 flex h-64 items-center">
            <ResponsiveContainer width="55%" height="100%">
              <PieChart>
                <Pie data={projectStatus} dataKey="count" nameKey="status" innerRadius={55} outerRadius={88} paddingAngle={3}>
                  {projectStatus.map((entry, index) => <Cell key={entry.status} fill={colors[index % colors.length]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div className="space-y-3">
              {projectStatus.map((entry, index) => <p key={entry.status} className="flex items-center gap-2 text-sm text-slate-600"><span className="size-2.5 rounded-full" style={{ backgroundColor: colors[index % colors.length] }} />{entry.status}<span className="font-semibold text-slate-900">{entry.count}</span></p>)}
            </div>
          </div>
        ) : <EmptyChart />}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 xl:col-span-2">
        <h2 className="font-semibold text-slate-900">Project-wise payments</h2>
        <p className="mt-1 text-xs text-slate-500">Recorded receipts compared with current unpaid balances.</p>
        {projectPayments.length ? (
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={projectPayments} margin={{ top: 8, right: 8, left: 4, bottom: 32 }}>
                <CartesianGrid stroke="#eef0f5" vertical={false} />
                <XAxis dataKey="title" axisLine={false} tickLine={false} interval={0} angle={-15} textAnchor="end" tick={{ fill: "#94a3b8", fontSize: 10 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: "#94a3b8", fontSize: 11 }} tickFormatter={currency} width={55} />
                <Tooltip formatter={(value) => currency(Number(value))} contentStyle={{ borderRadius: 12, borderColor: "#e2e8f0" }} />
                <Bar dataKey="received" name="Received" fill="#8b5cf6" radius={[5, 5, 0, 0]} />
                <Bar dataKey="outstanding" name="Outstanding" fill="#c4b5fd" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : <EmptyChart />}
      </section>
    </div>
  );
}

function EmptyChart() {
  return <div className="flex h-56 items-center justify-center text-sm text-slate-400">Add real project and payment records to see this chart.</div>;
}
