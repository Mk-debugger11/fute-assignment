import { extractText, getDocumentProxy } from "unpdf";
import { HttpError } from "./http";

export const MAX_FILE_BYTES = 2 * 1024 * 1024;
// Also caps what one AI comparison can cost.
const MAX_TEXT_LENGTH = 20_000;

// Checks the content, not just the file name, and returns the readable text.
export async function readDocument(fileName: string, bytes: Uint8Array): Promise<string> {
  if (bytes.length === 0) throw new HttpError(400, "The file is empty");
  if (bytes.length > MAX_FILE_BYTES) throw new HttpError(413, "The file is larger than 2 MB");

  const extension = fileName.toLowerCase().split(".").pop();
  let text: string;
  if (extension === "txt") text = readTxt(bytes);
  else if (extension === "pdf") text = await readPdf(bytes);
  else throw new HttpError(400, "Only .txt and .pdf files are accepted");

  text = text.trim();
  if (!text) throw new HttpError(400, "No readable text found. Scanned PDFs are not supported.");
  if (text.length > MAX_TEXT_LENGTH) throw new HttpError(413, "The document has more than 20,000 characters");
  return text;
}

function readTxt(bytes: Uint8Array) {
  try {
    const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    if (!text.includes("\0")) return text;
  } catch {
    // not UTF-8: fall through
  }
  throw new HttpError(400, "This is not a valid UTF-8 text file");
}

async function readPdf(bytes: Uint8Array) {
  try {
    // Copy: the PDF library takes ownership of the buffer it is given.
    const pdf = await getDocumentProxy(bytes.slice());
    const { text } = await extractText(pdf, { mergePages: true });
    return text.replaceAll("\0", "");
  } catch {
    throw new HttpError(400, "This PDF could not be read. It may be damaged or password protected.");
  }
}
