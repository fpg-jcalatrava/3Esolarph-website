/** Prevent user-controlled text from becoming an Excel formula. */
export function spreadsheetText(value:unknown):string {
 const text=String(value??'');
 return /^[\s\u0000-\u001f]*[=+\-@\t\r]/.test(text)?`'${text}`:text;
}
