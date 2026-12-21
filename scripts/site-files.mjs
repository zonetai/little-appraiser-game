/* 要發布的靜態檔（Vercel 只發布 dist/，伺服器程式、資料表、腳本不會被當成網頁公開） */
export const SITE_FILES = [/^[\w-]+\.(html|js|css)$/, /^assets\//, /^cubesprint\//, /^LICENSE$/, /^robots\.txt$/];
export const isSiteFile = (rel) => SITE_FILES.some((re) => re.test(rel));
