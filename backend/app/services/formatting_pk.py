from datetime import date, datetime

_EN_ONES = [
    "",
    "One",
    "Two",
    "Three",
    "Four",
    "Five",
    "Six",
    "Seven",
    "Eight",
    "Nine",
    "Ten",
    "Eleven",
    "Twelve",
    "Thirteen",
    "Fourteen",
    "Fifteen",
    "Sixteen",
    "Seventeen",
    "Eighteen",
    "Nineteen",
]
_EN_TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"]

_UR_NUMS = {
    0: "صفر",
    1: "ایک",
    2: "دو",
    3: "تین",
    4: "چار",
    5: "پانچ",
    6: "چھ",
    7: "سات",
    8: "آٹھ",
    9: "نو",
    10: "دس",
    11: "گیارہ",
    12: "بارہ",
    13: "تیرہ",
    14: "چودہ",
    15: "پندرہ",
    16: "سولہ",
    17: "سترہ",
    18: "اٹھارہ",
    19: "انیس",
    20: "بیس",
    21: "اکیس",
    22: "بائیس",
    23: "تئیس",
    24: "چوبیس",
    25: "پچیس",
    26: "چھبیس",
    27: "ستائیس",
    28: "اٹھائیس",
    29: "انتیس",
    30: "تیس",
    31: "اکتیس",
    32: "بتیس",
    33: "تینتیس",
    34: "چونتیس",
    35: "پینتیس",
    36: "چھتیس",
    37: "سینتیس",
    38: "اڑتیس",
    39: "انتالیس",
    40: "چالیس",
    41: "اکتالیس",
    42: "بیالیس",
    43: "تینتالیس",
    44: "چوالیس",
    45: "پینتالیس",
    46: "چھیالیس",
    47: "سینتالیس",
    48: "اڑتالیس",
    49: "انچاس",
    50: "پچاس",
    51: "اکیاون",
    52: "باون",
    53: "ترپن",
    54: "چون",
    55: "پچپن",
    56: "چھپن",
    57: "ستاون",
    58: "اٹھاون",
    59: "انسٹھ",
    60: "ساٹھ",
    70: "ستر",
    80: "اسی",
    85: "پچاسی",
    90: "نوے",
}

_EN_MONTHS = [
    "",
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
]

_UR_MONTHS = [
    "",
    "جنوری",
    "فروری",
    "مارچ",
    "اپریل",
    "مئی",
    "جون",
    "جولائی",
    "اگست",
    "ستمبر",
    "اکتوبر",
    "نومبر",
    "دسمبر",
]


def _two_digits_en(n: int) -> str:
    if n < 20:
        return _EN_ONES[n]
    tens, ones = divmod(n, 10)
    return f"{_EN_TENS[tens]}-{_EN_ONES[ones]}" if ones else _EN_TENS[tens]


def _three_digits_en(n: int) -> str:
    hundreds, rem = divmod(n, 100)
    parts: list[str] = []
    if hundreds:
        parts.append(f"{_EN_ONES[hundreds]} Hundred")
    if rem:
        parts.append(_two_digits_en(rem))
    return " ".join(parts)


def pkr_to_words_en(amount: int | float) -> str:
    """Convert PKR amount to Pakistani English words (using Lakh/Crore)."""
    n = int(round(amount))
    if n == 0:
        return "Pakistani Rupees Zero Only"
    if n < 0:
        return f"Minus {pkr_to_words_en(abs(n))}"

    crore, rem = divmod(n, 10_000_000)
    lakh, rem = divmod(rem, 100_000)
    thousand, rem = divmod(rem, 1000)

    parts: list[str] = []
    if crore:
        parts.append(f"{_three_digits_en(crore)} Crore")
    if lakh:
        parts.append(f"{_two_digits_en(lakh)} Lakh")
    if thousand:
        parts.append(f"{_two_digits_en(thousand)} Thousand")
    if rem:
        parts.append(_three_digits_en(rem))
    return f"Pakistani Rupees {' '.join(parts)} Only"


def _under_100_ur(n: int) -> str:
    if n in _UR_NUMS:
        return _UR_NUMS[n]
    tens = (n // 10) * 10
    ones = n % 10
    if tens in _UR_NUMS and ones in _UR_NUMS:
        return f"{_UR_NUMS[tens]} {_UR_NUMS[ones]}"
    return str(n)


def _under_1000_ur(n: int) -> str:
    hundreds, rem = divmod(n, 100)
    parts: list[str] = []
    if hundreds:
        parts.append(f"{_UR_NUMS.get(hundreds, str(hundreds))} سو")
    if rem:
        parts.append(_under_100_ur(rem))
    return " ".join(parts)


def pkr_to_words_ur(amount: int | float) -> str:
    """Convert PKR amount to Urdu words (using Lakh/Crore)."""
    n = int(round(amount))
    if n == 0:
        return "صفر روپے فقط"
    if n < 0:
        return f"منفی {pkr_to_words_ur(abs(n))}"

    crore, rem = divmod(n, 10_000_000)
    lakh, rem = divmod(rem, 100_000)
    thousand, rem = divmod(rem, 1000)

    parts: list[str] = []
    if crore:
        parts.append(f"{_under_1000_ur(crore)} کروڑ")
    if lakh:
        parts.append(f"{_under_100_ur(lakh)} لاکھ")
    if thousand:
        parts.append(f"{_under_100_ur(thousand)} ہزار")
    if rem:
        parts.append(_under_1000_ur(rem))
    return f"{' '.join(parts)} روپے فقط"


def format_pkr(amount: int | float, language: str = "en") -> str:
    n = int(round(amount))
    formatted_num = f"{n:,}"
    if language == "ur":
        return f"مبلغ {formatted_num} روپے ({pkr_to_words_ur(n)})"
    return f"PKR {formatted_num} ({pkr_to_words_en(n)})"


def format_date_pk(value: str | date, language: str = "en") -> str:
    if isinstance(value, str):
        try:
            dt = datetime.strptime(value[:10], "%Y-%m-%d").date()
        except ValueError:
            return value
    else:
        dt = value
    if language == "ur":
        return f"{dt.day} {_UR_MONTHS[dt.month]} {dt.year}"
    return f"{dt.day:02d} {_EN_MONTHS[dt.month]} {dt.year}"
