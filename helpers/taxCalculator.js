const INCOME_TAX_BRACKETS = [
  { limit: 14000000, rate: 0.06 },
  { limit: 50000000, rate: 0.15 },
  { limit: 88000000, rate: 0.24 },
  { limit: 150000000, rate: 0.35 },
  { limit: 300000000, rate: 0.38 },
  { limit: 500000000, rate: 0.4 },
  { limit: 1000000000, rate: 0.42 },
  { limit: Infinity, rate: 0.45 },
];

const toNumber = (value) => {
  const number = Number(String(value || "0").replace(/,/g, ""));
  return Number.isFinite(number) && number > 0 ? number : 0;
};

const toDateKey = (value) => {
  const date = value ? new Date(value) : new Date();
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
};

const getCurrentMonthKey = () => {
  const today = new Date();
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;
};

const getCurrentYear = () => new Date().getFullYear();

const isMonthKey = (value) => /^\d{4}-\d{2}$/.test(value || "");

const addMonths = (monthKey, amount) => {
  const [year, month] = monthKey.split("-").map(Number);
  const date = new Date(year, month - 1 + amount, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
};

const formatMonthLabel = (monthKey) => {
  const [year, month] = monthKey.split("-");
  return `${year}년 ${Number(month)}월`;
};

const formatKrw = (value) => {
  return `${Math.round(value || 0).toLocaleString("ko-KR")}원`;
};

const splitVat = (amount) => {
  const supply = Math.round((amount || 0) / 1.1);
  const vat = Math.round((amount || 0) - supply);
  return { supply, vat };
};

const getRecordDate = (record) => new Date(record.recordDate);

const filterRecordsByMonth = (records, monthKey) => {
  return records.filter((record) => record.dateKey && record.dateKey.startsWith(monthKey));
};

const filterRecordsByYear = (records, year) => {
  const yearText = String(year);
  return records.filter((record) => record.dateKey && record.dateKey.startsWith(yearText));
};

const filterRecordsByHalfYear = (records, year, half) => {
  return filterRecordsByYear(records, year).filter((record) => {
    const month = getRecordDate(record).getMonth() + 1;
    return half === 1 ? month >= 1 && month <= 6 : month >= 7 && month <= 12;
  });
};

const calculateIncomeTax = (income) => {
  const taxableIncome = Math.max(0, Math.round(income || 0));
  let previousLimit = 0;
  let tax = 0;
  const steps = [];

  for (const bracket of INCOME_TAX_BRACKETS) {
    if (taxableIncome <= previousLimit) break;

    const upper = Math.min(taxableIncome, bracket.limit);
    const taxablePart = upper - previousLimit;
    const taxPart = Math.round(taxablePart * bracket.rate);

    tax += taxPart;
    steps.push({
      range: bracket.limit === Infinity
        ? `${formatKrw(previousLimit)} 초과분`
        : `${formatKrw(previousLimit)} 초과 ~ ${formatKrw(bracket.limit)} 이하`,
      amount: taxablePart,
      rate: bracket.rate,
      tax: taxPart,
      text: `${formatKrw(taxablePart)} x ${Math.round(bracket.rate * 100)}% = ${formatKrw(taxPart)}`,
    });

    previousLimit = bracket.limit;
  }

  return {
    taxableIncome,
    tax,
    steps,
  };
};

const summarizeRecords = (records) => {
  const totals = records.reduce(
    (sum, record) => {
      sum.salesAmount += record.salesAmount || 0;
      sum.purchaseAmount += record.purchaseAmount || 0;
      sum.expenseAmount += record.expenseAmount || 0;
      return sum;
    },
    {
      salesAmount: 0,
      purchaseAmount: 0,
      expenseAmount: 0,
    }
  );

  const sales = splitVat(totals.salesAmount);
  const purchases = splitVat(totals.purchaseAmount);
  const expenses = splitVat(totals.expenseAmount);
  const inputVat = purchases.vat + expenses.vat;
  const vatPayable = sales.vat - inputVat;
  const cashProfit = totals.salesAmount - totals.purchaseAmount - totals.expenseAmount;
  const estimatedIncome = sales.supply - purchases.supply - expenses.supply;
  const incomeTax = calculateIncomeTax(estimatedIncome);

  return {
    ...totals,
    cashProfit,
    salesSupply: sales.supply,
    salesVat: sales.vat,
    purchaseSupply: purchases.supply,
    purchaseVat: purchases.vat,
    expenseSupply: expenses.supply,
    expenseVat: expenses.vat,
    inputVat,
    vatPayable,
    estimatedIncome,
    incomeTax,
  };
};

const groupByMonth = (records) => {
  const groups = new Map();

  records.forEach((record) => {
    const date = getRecordDate(record);
    const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    if (!groups.has(monthKey)) {
      groups.set(monthKey, []);
    }
    groups.get(monthKey).push(record);
  });

  return Array.from(groups.entries())
    .map(([month, monthRecords]) => ({
      month,
      label: formatMonthLabel(month),
      records: monthRecords,
      summary: summarizeRecords(monthRecords),
    }))
    .sort((a, b) => b.month.localeCompare(a.month));
};

const summarizeHalfYears = (records, year) => {
  return [
    {
      key: "first",
      label: `${year}년 상반기`,
      period: "1월 ~ 6월",
      records: filterRecordsByHalfYear(records, year, 1),
    },
    {
      key: "second",
      label: `${year}년 하반기`,
      period: "7월 ~ 12월",
      records: filterRecordsByHalfYear(records, year, 2),
    },
  ].map((item) => ({
    ...item,
    summary: summarizeRecords(item.records),
  }));
};

module.exports = {
  toNumber,
  toDateKey,
  getCurrentMonthKey,
  getCurrentYear,
  isMonthKey,
  addMonths,
  formatMonthLabel,
  formatKrw,
  splitVat,
  filterRecordsByMonth,
  filterRecordsByYear,
  summarizeRecords,
  groupByMonth,
  summarizeHalfYears,
};
