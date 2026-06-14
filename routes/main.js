const express = require("express");
const asyncHandler = require("express-async-handler");
const DailyRecord = require("../models/DailyRecord");
const {
  toNumber,
  toDateKey,
  getCurrentMonthKey,
  getCurrentYear,
  isMonthKey,
  addMonths,
  formatMonthLabel,
  formatKrw,
  filterRecordsByMonth,
  filterRecordsByYear,
  summarizeRecords,
  groupByMonth,
  summarizeHalfYears,
} = require("../helpers/taxCalculator");

const router = express.Router();

const viewLocals = {
  formatKrw,
};

router.get("/", asyncHandler(async (req, res) => {
  const records = await DailyRecord.find().sort({ recordDate: -1 });
  const selectedMonth = isMonthKey(req.query.month) ? req.query.month : getCurrentMonthKey();
  const selectedYear = Number(selectedMonth.slice(0, 4));
  const monthRecords = filterRecordsByMonth(records, selectedMonth);
  const cumulativeRecords = records.filter((record) => {
    return record.dateKey
      && record.dateKey.startsWith(String(selectedYear))
      && record.dateKey.slice(0, 7) <= selectedMonth;
  });
  const summary = summarizeRecords(monthRecords);
  const cumulativeSummary = summarizeRecords(cumulativeRecords);
  const halfYearSummaries = summarizeHalfYears(records, selectedYear);
  const monthlySummaries = groupByMonth(records).slice(0, 6);

  res.render("index", {
    locals: { title: "예상 세금 대시보드" },
    ...viewLocals,
    records: monthRecords,
    summary,
    cumulativeSummary,
    halfYearSummaries,
    monthlySummaries,
    selectedMonth,
    selectedMonthLabel: formatMonthLabel(selectedMonth),
    prevMonth: addMonths(selectedMonth, -1),
    nextMonth: addMonths(selectedMonth, 1),
  });
}));

router.get("/records", asyncHandler(async (req, res) => {
  const records = await DailyRecord.find().sort({ recordDate: -1 });

  res.render("records/list", {
    locals: { title: "일별 내역" },
    ...viewLocals,
    records,
  });
}));

router.get("/records/add", (req, res) => {
  res.render("records/form", {
    locals: { title: "일별 내역 추가" },
    record: null,
    action: "/records",
    buttonText: "저장",
  });
});

router.post("/records", asyncHandler(async (req, res) => {
  const dateKey = toDateKey(req.body.recordDate);
  const payload = {
    dateKey,
    recordDate: new Date(dateKey),
    salesAmount: toNumber(req.body.salesAmount),
    purchaseAmount: toNumber(req.body.purchaseAmount),
    expenseAmount: toNumber(req.body.expenseAmount),
    memo: req.body.memo || "",
  };

  await DailyRecord.findOneAndUpdate({ dateKey }, payload, {
    upsert: true,
    new: true,
    runValidators: true,
  });

  res.redirect(`/records?month=${dateKey.slice(0, 7)}`);
}));

router.get("/records/:id/edit", asyncHandler(async (req, res) => {
  const record = await DailyRecord.findById(req.params.id);
  if (!record) {
    return res.status(404).send("내역을 찾을 수 없습니다.");
  }

  res.render("records/form", {
    locals: { title: "일별 내역 수정" },
    record,
    action: `/records/${record._id}?_method=PUT`,
    buttonText: "수정",
  });
}));

router.put("/records/:id", asyncHandler(async (req, res) => {
  const dateKey = toDateKey(req.body.recordDate);
  await DailyRecord.findByIdAndUpdate(
    req.params.id,
    {
      dateKey,
      recordDate: new Date(dateKey),
      salesAmount: toNumber(req.body.salesAmount),
      purchaseAmount: toNumber(req.body.purchaseAmount),
      expenseAmount: toNumber(req.body.expenseAmount),
      memo: req.body.memo || "",
    },
    {
      new: true,
      runValidators: true,
    }
  );

  res.redirect("/records");
}));

router.delete("/records/:id", asyncHandler(async (req, res) => {
  await DailyRecord.findByIdAndDelete(req.params.id);
  res.redirect("/records");
}));

router.get("/tax", asyncHandler(async (req, res) => {
  const records = await DailyRecord.find().sort({ recordDate: -1 });
  const selectedYear = Number(req.query.year) || getCurrentYear();
  const yearRecords = filterRecordsByYear(records, selectedYear);
  const annualSummary = summarizeRecords(yearRecords);
  const halfYearSummaries = summarizeHalfYears(records, selectedYear);
  const monthlySummaries = groupByMonth(yearRecords);

  res.render("tax", {
    locals: { title: "예상 세금 계산" },
    ...viewLocals,
    selectedYear,
    prevYear: selectedYear - 1,
    nextYear: selectedYear + 1,
    summary: annualSummary,
    halfYearSummaries,
    monthlySummaries,
  });
}));

module.exports = router;
