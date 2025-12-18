export function utcDateStringToLocalDate (utcDateString)
{
    const today = new Date();
    today.setHours(0, 0, 0, 0)
    let localDate = new Date(new Date(utcDateString).getTime() - today.getTimezoneOffset() * 60000)
    return localDate;
}

/**
 * Format date to European standard yyyy-MM-dd
 * @param {string|Date} dateInput - Date string or Date object
 * @returns {string} Formatted date string (yyyy-MM-dd) or "N/A" if invalid
 */
export function formatDate(dateInput) {
    if (!dateInput) return "N/A";
    const date = new Date(dateInput);
    if (isNaN(date.getTime())) return "N/A";

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

/**
 * Format date and time to European standard yyyy-MM-dd HH:mm
 * @param {string|Date} dateInput - Date string or Date object
 * @returns {string} Formatted datetime string (yyyy-MM-dd HH:mm) or "N/A" if invalid
 */
export function formatDateTime(dateInput) {
    if (!dateInput) return "N/A";
    const date = new Date(dateInput);
    if (isNaN(date.getTime())) return "N/A";

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day} ${hours}:${minutes}`;
}

/**
 * Format time to 24-hour format HH:mm
 * @param {string|Date} dateInput - Date string or Date object
 * @returns {string} Formatted time string (HH:mm) or "-" if invalid
 */
export function formatTime(dateInput) {
    if (!dateInput) return "-";
    const date = new Date(dateInput);
    if (isNaN(date.getTime())) return "-";

    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${hours}:${minutes}`;
}

/**
 * Format date for display with weekday (e.g., "Monday, 2024-01-15")
 * @param {string|Date} dateInput - Date string or Date object
 * @returns {string} Formatted date with weekday
 */
export function formatDateWithWeekday(dateInput) {
    if (!dateInput) return "N/A";
    const date = new Date(dateInput);
    if (isNaN(date.getTime())) return "N/A";

    // European week starts on Monday (getDay() returns 0 for Sunday)
    const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const weekday = weekdays[date.getDay()];
    return `${weekday}, ${formatDate(date)}`;
}