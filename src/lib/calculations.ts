export function calculateProgress(totalTasks: number, completedTasks: number) {
  if (totalTasks <= 0) return 0;
  return Math.round((completedTasks / totalTasks) * 100);
}

export function calculateOutstanding(agreedAmount: number, receivedAmount: number) {
  return Math.max(0, roundMoney(agreedAmount - receivedAmount));
}

export function sumMoney(amounts: readonly number[]) {
  const totalCents = amounts.reduce(
    (total, amount) => total + Math.round((amount + Number.EPSILON) * 100),
    0,
  );
  return totalCents / 100;
}

function roundMoney(amount: number) {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}
