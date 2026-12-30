const n = Number(new URLSearchParams(location.search).get('id'));
location.replace(Number.isInteger(n) && n >= 1 && n <= 114 ? `/surahs/${n}` : '/aboutquran');
