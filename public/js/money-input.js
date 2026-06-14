(function () {
  const numberWords = ["", "일", "이", "삼", "사", "오", "육", "칠", "팔", "구"];
  const smallUnits = ["", "십", "백", "천"];
  const largeUnits = ["", "만", "억", "조", "경"];

  const onlyDigits = (value) => value.replace(/[^\d]/g, "");

  const normalizeDigits = (value) => {
    const digits = onlyDigits(value).replace(/^0+(?=\d)/, "");
    return digits === "0" ? "" : digits;
  };

  const formatNumber = (digits) => {
    if (!digits) return "";
    return Number(digits).toLocaleString("ko-KR");
  };

  const convertUnder10000 = (number) => {
    let result = "";
    const digits = String(number).padStart(4, "0").split("").map(Number);

    digits.forEach((digit, index) => {
      if (digit === 0) return;
      const unitIndex = 3 - index;
      const word = digit === 1 && unitIndex > 0 ? "" : numberWords[digit];
      result += word + smallUnits[unitIndex];
    });

    return result;
  };

  const toKoreanMoney = (digits) => {
    if (!digits) return "0원";

    let number = Number(digits);
    if (!Number.isFinite(number) || number <= 0) return "0원";

    const parts = [];
    let unitIndex = 0;

    while (number > 0) {
      const chunk = number % 10000;
      if (chunk > 0) {
        parts.unshift(convertUnder10000(chunk) + largeUnits[unitIndex]);
      }
      number = Math.floor(number / 10000);
      unitIndex += 1;
    }

    return `${parts.join("")}원`;
  };

  const updateKoreanText = (input, digits) => {
    const targetId = input.dataset.koreanTarget;
    if (!targetId) return;

    const target = document.getElementById(targetId);
    if (!target) return;

    target.textContent = toKoreanMoney(digits);
  };

  const formatInput = (input) => {
    const digits = normalizeDigits(input.value);
    input.value = formatNumber(digits);
    input.setSelectionRange(input.value.length, input.value.length);
    updateKoreanText(input, digits);
  };

  document.querySelectorAll(".money-input").forEach((input) => {
    formatInput(input);

    input.addEventListener("focus", () => {
      if (onlyDigits(input.value) === "0") {
        input.value = "";
        updateKoreanText(input, "");
      }
    });

    input.addEventListener("input", () => {
      formatInput(input);
    });
  });

  document.querySelectorAll("form").forEach((form) => {
    form.addEventListener("submit", () => {
      form.querySelectorAll(".money-input").forEach((input) => {
        input.value = onlyDigits(input.value);
      });
    });
  });
})();
