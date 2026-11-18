import { endOfDay, endOfMonth, format, startOfDay, startOfMonth, subMonths } from "date-fns";
import { Types } from "mongoose";
import Activity from "@/models/Activity";
import { calculateOutstanding, calculateProgress } from "@/lib/calculations";
import Client from "@/models/Client";
import Payment from "@/models/Payment";
import Project from "@/models/Project";
import Task from "@/models/Task";

export async function getDashboardData(userId: Types.ObjectId) {
  const now = new Date();
  const todayStart = startOfDay(now);
  const todayEnd = endOfDay(now);
  const nextWeekEnd = endOfDay(new Date(now.getTime() + 7 * 86400000));
  const nextTwoWeeksEnd = endOfDay(new Date(now.getTime() + 14 * 86400000));
  const monthStart = startOfMonth(subMonths(now, 5));

  const [
    clientCount,
    projectCount,
    projectStatus,
    taskCounts,
    paymentSummary,
    allProjects,
    taskDueToday,
    upcomingTasks,
    overdueTasks,
    recentTasks,
    recentActivity,
    monthPayments,
  ] = await Promise.all([
    Client.countDocuments({ userId }),
    Project.countDocuments({ userId }),
    Project.aggregate([
      { $match: { userId } },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
    Task.aggregate([
      { $match: { userId } },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
    Payment.aggregate([
      { $match: { userId } },
      { $group: { _id: null, received: { $sum: "$amount" } } },
    ]),
    Project.find({ userId })
      .select("title clientId status priority agreedAmount deadline createdAt")
      .populate("clientId", "name")
      .sort({ createdAt: -1 })
      .lean(),
    Task.find({ userId, status: { $ne: "Completed" }, deadline: { $gte: todayStart, $lte: todayEnd } })
      .populate("projectId", "title")
      .sort({ deadline: 1 })
      .limit(6)
      .lean(),
    Task.find({ userId, status: { $ne: "Completed" }, deadline: { $gt: todayEnd, $lte: nextWeekEnd } })
      .populate("projectId", "title")
      .sort({ deadline: 1 })
      .limit(6)
      .lean(),
    Task.find({ userId, status: { $ne: "Completed" }, deadline: { $lt: todayStart } })
      .populate("projectId", "title")
      .sort({ deadline: 1 })
      .limit(6)
      .lean(),
    Task.find({ userId, status: "Completed" })
      .populate("projectId", "title")
      .sort({ completedAt: -1 })
      .limit(5)
      .lean(),
    Activity.find({ userId })
      .populate("projectId", "title")
      .populate("clientId", "name")
      .sort({ createdAt: -1 })
      .limit(8)
      .lean(),
    Payment.aggregate([
      { $match: { userId, paymentDate: { $gte: monthStart, $lte: endOfMonth(now) } } },
      {
        $group: {
          _id: { year: { $year: "$paymentDate" }, month: { $month: "$paymentDate" } },
          earnings: { $sum: "$amount" },
        },
      },
    ]),
  ]);

  const projectIds = allProjects.map((project) => project._id);
  const [paymentsByProject, taskTotals] = await Promise.all([
    Payment.aggregate([
      { $match: { userId, projectId: { $in: projectIds } } },
      { $group: { _id: "$projectId", received: { $sum: "$amount" } } },
    ]),
    Task.aggregate([
      { $match: { userId, projectId: { $in: projectIds } } },
      {
        $group: {
          _id: "$projectId",
          total: { $sum: 1 },
          completed: { $sum: { $cond: [{ $eq: ["$status", "Completed"] }, 1, 0] } },
        },
      },
    ]),
  ]);

  const monthEarnings = Array.from({ length: 6 }, (_, index) => {
    const month = startOfMonth(subMonths(now, 5 - index));
    const match = monthPayments.find(
      (payment) => payment._id.year === Number(format(month, "yyyy")) && payment._id.month === Number(format(month, "M")),
    );
    return { month: format(month, "MMM"), earnings: match?.earnings ?? 0 };
  });

  const projectRows = allProjects.map((project) => {
    const received = paymentsByProject.find((payment) => payment._id.equals(project._id))?.received ?? 0;
    const taskData = taskTotals.find((task) => task._id.equals(project._id));
    return {
      ...project,
      received,
      outstanding: calculateOutstanding(project.agreedAmount, received),
      taskCount: taskData?.total ?? 0,
      progress: calculateProgress(taskData?.total ?? 0, taskData?.completed ?? 0),
    };
  });

  const activeProjects = projectRows
    .filter((project) => ["Planning", "In Progress", "On Hold"].includes(project.status))
    .sort((a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime());
  const approachingDeadlines = activeProjects.filter(
    (project) => new Date(project.deadline) >= todayStart && new Date(project.deadline) <= nextTwoWeeksEnd,
  );
  const taskCount = (status: string) => taskCounts.find((task) => task._id === status)?.count ?? 0;

  return {
    totals: {
      clients: clientCount,
      projects: projectCount,
      activeProjects: activeProjects.length,
      completedProjects: projectStatus.find((item) => item._id === "Completed")?.count ?? 0,
      earnings: paymentSummary[0]?.received ?? 0,
      outstanding: projectRows.reduce((total, project) => total + project.outstanding, 0),
    },
    projectStatus: projectStatus.map((item) => ({ status: item._id, count: item.count })),
    taskTotals: {
      dueToday: taskDueToday.length,
      upcoming: upcomingTasks.length,
      overdue: overdueTasks.length,
      completed: taskCount("Completed"),
    },
    taskDueToday,
    upcomingTasks,
    overdueTasks,
    recentTasks,
    recentActivity,
    monthEarnings,
    activeProjects: activeProjects.slice(0, 6),
    approachingDeadlines,
    projectPayments: projectRows
      .filter((project) => project.received > 0 || project.agreedAmount > 0)
      .sort((a, b) => b.received - a.received)
      .slice(0, 6)
      .map((project) => ({
        title: project.title,
        received: project.received,
        outstanding: project.outstanding,
      })),
  };
}
