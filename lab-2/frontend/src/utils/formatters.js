export function utcDateStringToLocalDate (utcDateString)
{
    const today = new Date();
    today.setHours(0, 0, 0, 0)
    let localDate = new Date(new Date(utcDateString).getTime() - today.getTimezoneOffset() * 60000)
    return localDate;
}