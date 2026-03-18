class DateTimeService {
  formatDateTime(value?: string | Date | null): string {
    if (!value) return "-";

    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) {
      return "-";
    }

    const parts = new Intl.DateTimeFormat("en-US", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }).formatToParts(date);

    const getPart = (type: Intl.DateTimeFormatPartTypes) =>
      parts.find((part) => part.type === type)?.value ?? "";

    const day = getPart("day");
    const month = getPart("month").toUpperCase();
    const year = getPart("year");
    const hour = getPart("hour");
    const minute = getPart("minute");
    const period = getPart("dayPeriod").toUpperCase();

    return `${day} ${month} ${year}, ${hour}:${minute} ${period}`;
  }
}

export const dateTimeService = new DateTimeService();
