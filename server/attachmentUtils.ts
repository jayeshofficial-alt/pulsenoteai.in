import zlib from 'zlib';
import { NOT_SPECIFIED_PHRASE, buildDeterministicStructuredNote } from './coreGuards.js';

export interface ParsedAttachmentResult {
  kind: 'image' | 'text' | 'unsupported';
  fileName: string;
  mimeType: string;
  extractedText: string;
  dataUrl?: string;
  note?: string;
}

function decodeBase64DataUrl(dataUrlOrBase64: string): Buffer | null {
  const raw = String(dataUrlOrBase64 || '').trim();
  if (!raw) return null;
  const commaIdx = raw.indexOf(',');
  const base64Part = raw.startsWith('data:') && commaIdx !== -1 ? raw.slice(commaIdx + 1) : raw;
  try {
    return Buffer.from(base64Part, 'base64');
  } catch {
    return null;
  }
}

function decodeXmlEntities(xml: string): string {
  return xml
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_m, dec) => String.fromCharCode(Number(dec) || 32))
    .replace(/&#x([0-9a-f]+);/gi, (_m, hex) => String.fromCharCode(parseInt(hex, 16) || 32));
}

/**
 * Extracts plain text from a DOCX buffer by locating `word/document.xml`
 * in the ZIP central directory and inflating it with Node's built-in `zlib`.
 */
export function extractTextFromDocxBuffer(buf: Buffer): string {
  // Locate End of Central Directory (PK\x05\x06)
  let eocdOffset = -1;
  for (let i = Math.max(0, buf.length - 65557); i <= buf.length - 22; i++) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
    }
  }
  if (eocdOffset === -1) return '';

  const cdOffset = buf.readUInt32LE(eocdOffset + 16);
  const cdEntries = buf.readUInt16LE(eocdOffset + 10);
  let cursor = cdOffset;

  for (let idx = 0; idx < cdEntries && cursor + 46 <= buf.length; idx++) {
    if (buf.readUInt32LE(cursor) !== 0x02014b50) break;
    const method = buf.readUInt16LE(cursor + 10);
    const compressedSize = buf.readUInt32LE(cursor + 20);
    const fileNameLen = buf.readUInt16LE(cursor + 28);
    const extraLen = buf.readUInt16LE(cursor + 30);
    const commentLen = buf.readUInt16LE(cursor + 32);
    const localHeaderOffset = buf.readUInt32LE(cursor + 42);
    const entryName = buf.toString('utf8', cursor + 46, cursor + 46 + fileNameLen);
    cursor += 46 + fileNameLen + extraLen + commentLen;

    if (entryName !== 'word/document.xml') continue;
    if (localHeaderOffset + 30 > buf.length || buf.readUInt32LE(localHeaderOffset) !== 0x04034b50) {
      return '';
    }

    const lhNameLen = buf.readUInt16LE(localHeaderOffset + 26);
    const lhExtraLen = buf.readUInt16LE(localHeaderOffset + 28);
    const dataStart = localHeaderOffset + 30 + lhNameLen + lhExtraLen;
    const compressedSlice = buf.subarray(dataStart, dataStart + compressedSize);

    let xmlBuf: Buffer;
    if (method === 0) {
      xmlBuf = compressedSlice;
    } else if (method === 8) {
      xmlBuf = zlib.inflateRawSync(compressedSlice);
    } else {
      return '';
    }

    const xml = xmlBuf.toString('utf8');
    const text = xml
      .replace(/<w:tab\b[^>]*\/>/g, '\t')
      .replace(/<w:br\b[^>]*\/>/g, '\n')
      .replace(/<\/w:p>/g, '\n')
      .replace(/<\/w:tr>/g, '\n')
      .replace(/<\/w:tc>/g, ' | ')
      .replace(/<[^>]+>/g, '');

    return decodeXmlEntities(text)
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  return '';
}

function unescapePdfLiteral(str: string): string {
  return str
    .replace(/\\n/g, '\n')
    .replace(/\\r/g, '\r')
    .replace(/\\t/g, '\t')
    .replace(/\\\(/g, '(')
    .replace(/\\\)/g, ')')
    .replace(/\\\\/g, '\\')
    .replace(/\\([0-7]{1,3})/g, (_m, oct) => String.fromCharCode(parseInt(oct, 8)));
}

function extractTextOperatorsFromPdfContent(content: string): string {
  const chunks: string[] = [];
  const tjMatches = content.matchAll(/\((?:\\.|[^\\()])*\)\s*Tj/g);
  for (const m of tjMatches) {
    const inner = m[0].replace(/\)\s*Tj$/, '').slice(1);
    chunks.push(unescapePdfLiteral(inner));
  }

  const tjArrayMatches = content.matchAll(/\[([\s\S]*?)\]\s*TJ/g);
  for (const arr of tjArrayMatches) {
    const literals = arr[1].matchAll(/\((?:\\.|[^\\()])*\)/g);
    const parts: string[] = [];
    for (const lit of literals) {
      parts.push(unescapePdfLiteral(lit[0].slice(1, -1)));
    }
    if (parts.length > 0) chunks.push(parts.join(''));
  }

  return chunks.join(' ').replace(/\s+/g, ' ').trim();
}

/**
 * Extracts readable text from a PDF buffer (supports plain text and FlateDecode streams).
 */
export function extractTextFromPdfBuffer(buf: Buffer): string {
  const latin = buf.toString('latin1');
  const collected: string[] = [];

  // Inspect uncompressed streams and inflate FlateDecode streams
  const streamRegex = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
  for (const match of latin.matchAll(streamRegex)) {
    const startOffset = (match.index ?? 0) + match[0].indexOf(match[1]);
    const rawSlice = buf.subarray(startOffset, startOffset + match[1].length);

    let decoded = '';
    try {
      decoded = zlib.inflateSync(rawSlice).toString('latin1');
    } catch {
      decoded = match[1];
    }

    if (/Tj|TJ/.test(decoded)) {
      const opText = extractTextOperatorsFromPdfContent(decoded);
      if (opText) collected.push(opText);
    }
  }

  if (collected.length === 0) {
    const directText = extractTextOperatorsFromPdfContent(latin);
    if (directText) collected.push(directText);
  }

  return collected.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

/**
 * Parses uploaded attachment data into an image payload or extracted plain text.
 */
export function extractAttachmentContent(params: {
  fileName?: string;
  mimeType?: string;
  data?: string;
}): ParsedAttachmentResult {
  const fileName = String(params.fileName || 'attachment').trim();
  const mimeType = String(params.mimeType || 'application/octet-stream').trim().toLowerCase();
  const rawData = String(params.data || '');
  const lowerName = fileName.toLowerCase();

  if (mimeType.startsWith('image/') || /\.(png|jpe?g|webp|gif)$/i.test(lowerName)) {
    const dataUrl = rawData.startsWith('data:') || rawData.startsWith('http')
      ? rawData
      : `data:${mimeType || 'image/jpeg'};base64,${rawData}`;
    return {
      kind: 'image',
      fileName,
      mimeType: mimeType || 'image/jpeg',
      extractedText: '',
      dataUrl,
    };
  }

  const buf = decodeBase64DataUrl(rawData);
  if (!buf || buf.length === 0) {
    return {
      kind: 'unsupported',
      fileName,
      mimeType,
      extractedText: '',
      note: 'Attachment payload was empty or unreadable.',
    };
  }

  if (
    mimeType.startsWith('text/') ||
    mimeType.includes('json') ||
    mimeType.includes('csv') ||
    /\.(txt|md|csv|json|log)$/i.test(lowerName)
  ) {
    const extracted = buf.toString('utf8').replace(/\r\n/g, '\n').trim().slice(0, 50000);
    return {
      kind: extracted ? 'text' : 'unsupported',
      fileName,
      mimeType,
      extractedText: extracted,
      note: extracted ? undefined : 'The uploaded text file is empty.',
    };
  }

  if (lowerName.endsWith('.docx') || mimeType.includes('wordprocessingml')) {
    try {
      const extracted = extractTextFromDocxBuffer(buf).slice(0, 50000);
      return {
        kind: extracted ? 'text' : 'unsupported',
        fileName,
        mimeType,
        extractedText: extracted,
        note: extracted ? undefined : 'Could not extract readable text from this DOCX file.',
      };
    } catch {
      return {
        kind: 'unsupported',
        fileName,
        mimeType,
        extractedText: '',
        note: 'Could not extract text from this DOCX archive.',
      };
    }
  }

  if (lowerName.endsWith('.pdf') || mimeType.includes('pdf')) {
    try {
      const extracted = extractTextFromPdfBuffer(buf).slice(0, 50000);
      return {
        kind: extracted ? 'text' : 'unsupported',
        fileName,
        mimeType,
        extractedText: extracted,
        note: extracted
          ? undefined
          : 'This PDF appears scanned/image-only or uses compressed font encoding. Try uploading a screenshot/image of the page or pasting the text directly.',
      };
    } catch {
      return {
        kind: 'unsupported',
        fileName,
        mimeType,
        extractedText: '',
        note: 'Could not extract readable text from this PDF file.',
      };
    }
  }

  // Fallback UTF-8 check for legacy .doc or unknown text-like blobs
  const textCandidate = buf.toString('utf8').replace(/[^\x20-\x7E\n\r\t]/g, ' ').replace(/\s{3,}/g, ' ').trim();
  if (textCandidate.length >= 20) {
    return {
      kind: 'text',
      fileName,
      mimeType,
      extractedText: textCandidate.slice(0, 50000),
    };
  }

  return {
    kind: 'unsupported',
    fileName,
    mimeType,
    extractedText: '',
    note: `Unsupported binary format (${fileName}). Supported formats: PNG, JPG, WEBP, PDF, DOCX, TXT, MD, CSV, and JSON.`,
  };
}

/**
 * Produces an input-grounded structured summary when a document attachment is analyzed
 * without external LLM connectivity.
 */
export function buildDeterministicAttachmentAnalysis(
  fileName: string,
  extractedText: string,
  userPrompt: string
): string {
  const cleanText = String(extractedText || '').trim();
  const wordCount = cleanText ? cleanText.split(/\s+/).filter(Boolean).length : 0;
  const lineCount = cleanText ? cleanText.split(/\r?\n/).filter((l) => l.trim()).length : 0;

  const metrics = Array.from(
    new Set(
      cleanText.match(/\b\d+(?:[.,/]\d+)?(?:\s*(?:mg|mcg|g|ml|mmhg|bpm|lbs|kg|%|weeks?|days?|months?|years?))?\b/gi) || []
    )
  ).slice(0, 12);

  const structuredSoap = buildDeterministicStructuredNote(cleanText, ['subjective', 'objective', 'assessment', 'plan']);
  const isClinicalLooking =
    structuredSoap.objective !== NOT_SPECIFIED_PHRASE ||
    /\b(patient|bp|hr|diagnosis|medication|soap|clinical|lab|symptoms?)\b/i.test(`${userPrompt}\n${cleanText}`);

  const lines: string[] = [
    `### Attachment Analysis: ${fileName}`,
    `- **Extracted Volume:** ${wordCount} words across ${lineCount} non-empty line(s)`,
    userPrompt ? `- **Requested Focus:** ${userPrompt}` : '',
    metrics.length > 0 ? `- **Key Numeric Metrics / Dosages Found:** ${metrics.join(', ')}` : '',
    '',
  ].filter(Boolean);

  if (isClinicalLooking) {
    lines.push(
      '### Structured Summary (Grounded in Attachment)',
      `- **Subjective:** ${structuredSoap.subjective}`,
      `- **Objective:** ${structuredSoap.objective}`,
      `- **Assessment:** ${structuredSoap.assessment}`,
      `- **Plan:** ${structuredSoap.plan}`,
      ''
    );
  } else {
    const previewLines = cleanText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .slice(0, 10);
    lines.push('### Key Excerpts', ...previewLines.map((l) => `- ${l}`), '');
  }

  return lines.join('\n');
}
