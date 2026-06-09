import {
  PDFDocument,
  StandardFonts,
  rgb,
  type PDFFont,
  type PDFPage,
  type RGB
} from "pdf-lib";
import type { AnalysisJson, CitationSourceJson } from "@/lib/validation/schemas";

const PAGE_WIDTH = 612;
const PAGE_HEIGHT = 792;
const MARGIN_X = 48;
const BOTTOM_MARGIN = 58;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN_X * 2;

const colors = {
  ink: rgb(0.08, 0.12, 0.18),
  muted: rgb(0.34, 0.4, 0.49),
  faint: rgb(0.87, 0.9, 0.94),
  panel: rgb(0.97, 0.985, 0.99),
  cyan: rgb(0.03, 0.55, 0.66),
  mint: rgb(0.12, 0.68, 0.52),
  violet: rgb(0.36, 0.28, 0.68),
  amber: rgb(0.78, 0.47, 0.08),
  rose: rgb(0.72, 0.17, 0.27),
  navy: rgb(0.04, 0.08, 0.14),
  white: rgb(1, 1, 1)
};

type Fonts = {
  regular: PDFFont;
  bold: PDFFont;
  italic: PDFFont;
};

type TextOptions = {
  size?: number;
  lineHeight?: number;
  color?: RGB;
  font?: PDFFont;
  indent?: number;
  maxWidth?: number;
};

export type PdfExportMode = "english" | "urdu" | "bilingual";

function normalizePdfText(text: string) {
  return text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, "\"")
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/[\u2022]/g, "-")
    .replace(/[^\x09\x0A\x0D\x20-\x7E]/g, "")
    .replace(/\t/g, "  ")
    .replace(/\s+/g, " ")
    .trim();
}

function titleCase(value: string | undefined | null) {
  return (value ?? "unknown")
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatDate(date = new Date()) {
  return new Intl.DateTimeFormat("en", {
    month: "long",
    day: "numeric",
    year: "numeric"
  }).format(date);
}

function citationLabel(source: CitationSourceJson) {
  const authors =
    source.authors.length === 0
      ? source.publisher
      : source.authors.length === 1
        ? source.authors[0]
        : `${source.authors[0]} et al.`;
  const year = source.year ? ` (${source.year})` : "";
  const doi = source.doi ? ` DOI: ${source.doi}.` : "";
  return `${authors}${year}. ${source.title}. ${source.publisher}.${doi} ${source.url}`;
}

function wrapText(text: string, font: PDFFont, size: number, maxWidth: number) {
  const normalized = normalizePdfText(text);
  if (!normalized) return [""];

  const words = normalized.split(/\s+/);
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
      current = candidate;
      continue;
    }

    if (current) lines.push(current);

    if (font.widthOfTextAtSize(word, size) > maxWidth) {
      let chunk = "";
      for (const char of word) {
        const next = `${chunk}${char}`;
        if (font.widthOfTextAtSize(next, size) <= maxWidth) {
          chunk = next;
        } else {
          if (chunk) lines.push(chunk);
          chunk = char;
        }
      }
      current = chunk;
    } else {
      current = word;
    }
  }

  if (current) lines.push(current);
  return lines;
}

class ReportBuilder {
  private page: PDFPage;
  private y = 0;

  constructor(
    private readonly doc: PDFDocument,
    private readonly fonts: Fonts
  ) {
    this.page = this.doc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
    this.y = PAGE_HEIGHT - 58;
  }

  private addPage() {
    this.page = this.doc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
    this.y = PAGE_HEIGHT - 64;
    this.page.drawText("MirrorMind Reasoning Report", {
      x: MARGIN_X,
      y: PAGE_HEIGHT - 36,
      size: 9,
      font: this.fonts.bold,
      color: colors.cyan
    });
    this.page.drawLine({
      start: { x: MARGIN_X, y: PAGE_HEIGHT - 46 },
      end: { x: PAGE_WIDTH - MARGIN_X, y: PAGE_HEIGHT - 46 },
      thickness: 0.7,
      color: colors.faint
    });
  }

  private ensureSpace(height: number) {
    if (this.y - height < BOTTOM_MARGIN) this.addPage();
  }

  private drawRule(y = this.y, color = colors.faint) {
    this.page.drawLine({
      start: { x: MARGIN_X, y },
      end: { x: PAGE_WIDTH - MARGIN_X, y },
      thickness: 0.8,
      color
    });
  }

  drawCover(analysis: AnalysisJson) {
    this.page.drawRectangle({
      x: 0,
      y: PAGE_HEIGHT - 192,
      width: PAGE_WIDTH,
      height: 192,
      color: colors.navy
    });
    this.page.drawRectangle({
      x: 0,
      y: PAGE_HEIGHT - 192,
      width: PAGE_WIDTH,
      height: 6,
      color: colors.cyan
    });
    this.page.drawCircle({
      x: PAGE_WIDTH - 88,
      y: PAGE_HEIGHT - 78,
      size: 34,
      color: rgb(0.06, 0.25, 0.32)
    });
    this.page.drawText("MirrorMind", {
      x: MARGIN_X,
      y: PAGE_HEIGHT - 64,
      size: 16,
      font: this.fonts.bold,
      color: colors.white
    });
    this.page.drawText("Reasoning Report", {
      x: MARGIN_X,
      y: PAGE_HEIGHT - 88,
      size: 28,
      font: this.fonts.bold,
      color: colors.white
    });
    this.page.drawText("Structured reflection before persuasion", {
      x: MARGIN_X,
      y: PAGE_HEIGHT - 112,
      size: 10,
      font: this.fonts.regular,
      color: rgb(0.72, 0.86, 0.9)
    });

    this.y = PAGE_HEIGHT - 230;
    this.drawHeading(analysis.title, 20, colors.ink);
    this.drawMetaRow([
      `Mode: ${titleCase(analysis.mode)}`,
      `Analysis: ${analysis.analysisMode ?? "MirrorMind"}`,
      `Generated: ${formatDate()}`
    ]);
  }

  drawMetaRow(items: string[]) {
    const gap = 10;
    const width = (CONTENT_WIDTH - gap * (items.length - 1)) / items.length;
    this.ensureSpace(44);

    items.forEach((item, index) => {
      const x = MARGIN_X + index * (width + gap);
      this.page.drawRectangle({
        x,
        y: this.y - 34,
        width,
        height: 34,
        color: colors.panel,
        borderColor: colors.faint,
        borderWidth: 0.8
      });
      this.page.drawText(normalizePdfText(item), {
        x: x + 10,
        y: this.y - 22,
        size: 8.5,
        font: this.fonts.bold,
        color: colors.muted
      });
    });

    this.y -= 52;
  }

  drawHeading(text: string, size = 15, color = colors.ink) {
    const lines = wrapText(text, this.fonts.bold, size, CONTENT_WIDTH);
    this.ensureSpace(lines.length * (size + 5) + 10);
    lines.forEach((line) => {
      this.page.drawText(line, {
        x: MARGIN_X,
        y: this.y,
        size,
        font: this.fonts.bold,
        color
      });
      this.y -= size + 5;
    });
    this.y -= 5;
  }

  drawSectionTitle(title: string) {
    this.ensureSpace(36);
    this.drawRule(this.y + 8);
    this.page.drawText(normalizePdfText(title).toUpperCase(), {
      x: MARGIN_X,
      y: this.y - 14,
      size: 9,
      font: this.fonts.bold,
      color: colors.cyan
    });
    this.y -= 34;
  }

  drawParagraph(text: string, options: TextOptions = {}) {
    const size = options.size ?? 10;
    const lineHeight = options.lineHeight ?? 14;
    const font = options.font ?? this.fonts.regular;
    const color = options.color ?? colors.ink;
    const indent = options.indent ?? 0;
    const maxWidth = options.maxWidth ?? CONTENT_WIDTH - indent;
    const lines = wrapText(text, font, size, maxWidth);

    for (const line of lines) {
      this.ensureSpace(lineHeight + 4);
      this.page.drawText(line, {
        x: MARGIN_X + indent,
        y: this.y,
        size,
        font,
        color
      });
      this.y -= lineHeight;
    }
  }

  drawBox(title: string, body: string, accent = colors.cyan) {
    const titleSize = 9;
    const bodySize = 10;
    const bodyLines = wrapText(body, this.fonts.regular, bodySize, CONTENT_WIDTH - 28);
    const height = Math.max(70, 34 + bodyLines.length * 14);
    this.ensureSpace(height + 14);

    this.page.drawRectangle({
      x: MARGIN_X,
      y: this.y - height,
      width: CONTENT_WIDTH,
      height,
      color: colors.panel,
      borderColor: colors.faint,
      borderWidth: 0.8
    });
    this.page.drawRectangle({
      x: MARGIN_X,
      y: this.y - height,
      width: 4,
      height,
      color: accent
    });
    this.page.drawText(normalizePdfText(title).toUpperCase(), {
      x: MARGIN_X + 14,
      y: this.y - 22,
      size: titleSize,
      font: this.fonts.bold,
      color: accent
    });

    let textY = this.y - 42;
    bodyLines.forEach((line) => {
      this.page.drawText(line, {
        x: MARGIN_X + 14,
        y: textY,
        size: bodySize,
        font: this.fonts.regular,
        color: colors.ink
      });
      textY -= 14;
    });

    this.y -= height + 18;
  }

  drawScores(scores: AnalysisJson["scores"]) {
    this.drawSectionTitle("Reasoning Scores");
    const entries = [
      ["Clarity", scores.clarity, colors.cyan],
      ["Evidence", scores.evidence, colors.mint],
      ["Empathy", scores.empathy, colors.violet],
      ["Bias Awareness", scores.biasAwareness, colors.amber],
      ["Counterargument", scores.counterargumentHandling, colors.rose]
    ] as const;
    const gap = 8;
    const width = (CONTENT_WIDTH - gap * 2) / 3;
    const height = 76;

    entries.forEach(([label, score, accent], index) => {
      if (index === 3) this.y -= 10;
      this.ensureSpace(height + 12);
      const column = index % 3;
      const x = MARGIN_X + column * (width + gap);
      const rowY = this.y - height;

      this.page.drawRectangle({
        x,
        y: rowY,
        width,
        height,
        color: colors.panel,
        borderColor: colors.faint,
        borderWidth: 0.8
      });
      this.page.drawText(label, {
        x: x + 12,
        y: rowY + 50,
        size: 8,
        font: this.fonts.bold,
        color: colors.muted
      });
      this.page.drawText(String(score), {
        x: x + 12,
        y: rowY + 24,
        size: 22,
        font: this.fonts.bold,
        color: colors.ink
      });
      this.page.drawText("/100", {
        x: x + 54,
        y: rowY + 28,
        size: 8,
        font: this.fonts.regular,
        color: colors.muted
      });
      this.page.drawRectangle({
        x: x + 12,
        y: rowY + 12,
        width: width - 24,
        height: 4,
        color: rgb(0.89, 0.92, 0.95)
      });
      this.page.drawRectangle({
        x: x + 12,
        y: rowY + 12,
        width: ((width - 24) * score) / 100,
        height: 4,
        color: accent
      });

      if (column === 2 || index === entries.length - 1) this.y -= height + 10;
    });
  }

  drawList(items: string[], emptyText: string, accent = colors.cyan) {
    if (items.length === 0) {
      this.drawParagraph(emptyText, { color: colors.muted });
      this.y -= 8;
      return;
    }

    items.forEach((item) => {
      this.ensureSpace(28);
      this.page.drawCircle({
        x: MARGIN_X + 4,
        y: this.y + 3,
        size: 2.2,
        color: accent
      });
      this.drawParagraph(item, { indent: 14, maxWidth: CONTENT_WIDTH - 14 });
      this.y -= 3;
    });
  }

  drawCitations(citations: AnalysisJson["citations"]) {
    this.drawSectionTitle("Evidence & Citations");

    if (!citations?.sources.length) {
      this.drawParagraph("Sources unavailable for this session.", {
        color: colors.muted,
        font: this.fonts.italic
      });
      return;
    }

    citations.sources.forEach((source, index) => {
      const label = `${index + 1}. ${citationLabel(source)}`;
      const meta = `${source.stance.toUpperCase()} | ${source.credibility.toUpperCase()} credibility | ${source.relevance}/100 relevance`;
      this.ensureSpace(64);
      this.drawParagraph(label, { font: this.fonts.bold, size: 9.5, lineHeight: 13 });
      this.drawParagraph(meta, {
        size: 8,
        lineHeight: 11,
        color: colors.cyan,
        font: this.fonts.bold
      });
      this.drawParagraph(`Matched claim: ${source.matchedClaim}`, {
        size: 8.5,
        lineHeight: 12,
        color: colors.muted
      });
      if (source.summary) {
        this.drawParagraph(source.summary, {
          size: 8.5,
          lineHeight: 12,
          color: colors.muted
        });
      }
      this.y -= 8;
    });
  }

  drawFooter() {
    const pages = this.doc.getPages();
    pages.forEach((page, index) => {
      page.drawLine({
        start: { x: MARGIN_X, y: 38 },
        end: { x: PAGE_WIDTH - MARGIN_X, y: 38 },
        thickness: 0.7,
        color: colors.faint
      });
      page.drawText("MirrorMind", {
        x: MARGIN_X,
        y: 22,
        size: 8,
        font: this.fonts.bold,
        color: colors.muted
      });
      page.drawText(`Page ${index + 1} of ${pages.length}`, {
        x: PAGE_WIDTH - MARGIN_X - 54,
        y: 22,
        size: 8,
        font: this.fonts.regular,
        color: colors.muted
      });
    });
  }
}

export async function createReportPdfBlob(analysis: AnalysisJson) {
  return createReportPdfBlobWithOptions(analysis, { outputLanguage: "english" });
}

export async function createReportPdfBlobWithOptions(
  analysis: AnalysisJson,
  options: { outputLanguage?: PdfExportMode } = {}
) {
  const doc = await PDFDocument.create();
  doc.setTitle(`MirrorMind Report - ${normalizePdfText(analysis.title)}`);
  doc.setAuthor("MirrorMind");
  doc.setSubject("Reasoning analysis report");
  doc.setCreator("MirrorMind");
  doc.setProducer("MirrorMind");

  const fonts = {
    regular: await doc.embedFont(StandardFonts.Helvetica),
    bold: await doc.embedFont(StandardFonts.HelveticaBold),
    italic: await doc.embedFont(StandardFonts.HelveticaOblique)
  };
  const report = new ReportBuilder(doc, fonts);
  const outputLanguage = options.outputLanguage ?? "english";

  report.drawCover(analysis);
  report.drawBox("Executive Summary", analysis.summary, colors.cyan);
  if (outputLanguage !== "english") {
    report.drawBox(
      "Multilingual Export Note",
      "This PDF uses standard embedded PDF fonts for portability. Urdu or bilingual app content is preserved in MirrorMind, while this portable export includes normalized English and multilingual metadata.",
      colors.amber
    );
  }
  if (analysis.languageProfile) {
    report.drawSectionTitle("Language Profile");
    report.drawParagraph(
      `Detected: ${titleCase(analysis.languageProfile.detectedInputLanguage)} | Selected: ${titleCase(analysis.languageProfile.selectedInputLanguage)} | Output: ${titleCase(analysis.languageProfile.outputLanguage)} | Confidence: ${analysis.languageProfile.confidence}/100`,
      { font: fonts.bold }
    );
    report.drawParagraph(`Original input: ${analysis.languageProfile.originalText}`, {
      color: colors.muted
    });
    report.drawParagraph(
      `Normalized English: ${analysis.languageProfile.normalizedEnglishText}`,
      { color: colors.muted }
    );
    report.drawList(
      analysis.languageProfile.translationWarnings,
      "No translation warnings were reported.",
      colors.amber
    );
  }
  report.drawBox("Main Claim", analysis.mainClaim, colors.mint);
  report.drawScores(analysis.scores);

  if (analysis.claimGenome) {
    report.drawSectionTitle("Claim Genome");
    report.drawParagraph(
      `Dominant claim type: ${titleCase(analysis.claimGenome.dominantClaimType)}. ${analysis.claimGenome.notes}`,
      { color: colors.muted }
    );
    analysis.claimGenome.claims.forEach((claim) => {
      report.drawParagraph(
        `${titleCase(claim.type)} | ${titleCase(claim.evidenceNeed)} evidence need | ${claim.confidence}/100 confidence`,
        { font: fonts.bold, size: 9.5 }
      );
      report.drawParagraph(claim.text, { size: 9.5, lineHeight: 13 });
      report.drawParagraph(claim.explanation, {
        size: 8.5,
        lineHeight: 12,
        color: colors.muted
      });
      report.drawParagraph("", { lineHeight: 4 });
    });
  }

  if (analysis.evidenceTriangulation) {
    report.drawSectionTitle("Evidence Triangulation");
    report.drawParagraph(
      `Overall: ${titleCase(analysis.evidenceTriangulation.overallSupportLabel)} | Confidence: ${titleCase(analysis.evidenceTriangulation.evidenceConfidence)} | Disagreement: ${titleCase(analysis.evidenceTriangulation.disagreementLevel)} | Research depth: ${titleCase(analysis.evidenceTriangulation.researchDepth)}`,
      { font: fonts.bold }
    );
    report.drawParagraph(
      `Sources: ${analysis.evidenceTriangulation.supportCount} support, ${analysis.evidenceTriangulation.challengeCount} challenge, ${analysis.evidenceTriangulation.contextCount} context, ${analysis.evidenceTriangulation.emptyCount} unmatched claims.`,
      { color: colors.muted }
    );
    report.drawParagraph(analysis.evidenceTriangulation.summary, { color: colors.muted });
  }

  report.drawSectionTitle("Supporting Reasons");
  analysis.supportingReasons.forEach((reason) => {
    report.drawParagraph(`${reason.text} (${reason.strength}/100 strength)`, {
      font: fonts.bold
    });
    report.drawList(reason.assumptions, "No assumptions listed for this reason.", colors.violet);
    report.drawParagraph("", { lineHeight: 4 });
  });

  report.drawSectionTitle("Hidden Assumptions");
  report.drawList(
    analysis.hiddenAssumptions,
    "No major hidden assumption was detected.",
    colors.amber
  );

  report.drawBox(
    "Strongest Counterargument",
    [
      analysis.strongestCounterargument.claim,
      ...analysis.strongestCounterargument.reasons,
      `Why it matters: ${analysis.strongestCounterargument.whyItMatters}`
    ].join(" "),
    colors.rose
  );

  report.drawSectionTitle("Evidence Needed");
  report.drawList(analysis.evidenceNeeded, "No evidence gaps were listed.", colors.mint);

  report.drawSectionTitle("Reflection Questions");
  report.drawList(analysis.reflectionQuestions, "No reflection questions were listed.", colors.cyan);

  report.drawCitations(analysis.citations);

  if (analysis.reasoningRiskAudit) {
    report.drawSectionTitle("Reasoning Risk Audit");
    report.drawParagraph(
      `Reliability level: ${titleCase(analysis.reasoningRiskAudit.reliabilityLevel)}.`,
      { font: fonts.bold }
    );
    report.drawParagraph(analysis.reasoningRiskAudit.recommendedNextStep, {
      color: colors.muted
    });
    report.drawList(
      analysis.reasoningRiskAudit.risks.map(
        (risk) => `${titleCase(risk.type)} (${risk.severity}): ${risk.explanation}`
      ),
      "No major reasoning risks were listed.",
      colors.rose
    );
  }

  if (analysis.reasoningReplay) {
    report.drawSectionTitle("Reasoning Replay");
    report.drawParagraph(analysis.reasoningReplay.summary, { color: colors.muted });
    report.drawList(
      analysis.reasoningReplay.rounds.map(
        (round, index) =>
          `${index + 1}. ${round.title} [${titleCase(round.status)}]: ${round.content}`
      ),
      "No replay rounds were available.",
      colors.cyan
    );
  }

  if (analysis.revisionSummary) {
    report.drawSectionTitle("Improvement Timeline");
    report.drawParagraph(analysis.revisionSummary.summary, { font: fonts.bold });
    report.drawList(
      [
        ...analysis.revisionSummary.improved,
        ...analysis.revisionSummary.declined,
        ...analysis.revisionSummary.stillNeedsWork
      ],
      "No revision details were available.",
      colors.mint
    );
  }

  if (analysis.rubricEvaluation) {
    report.drawSectionTitle("Rubric Evaluation");
    report.drawParagraph(
      `Awarded ${analysis.rubricEvaluation.awardedMarks}/${analysis.rubricEvaluation.totalMarks} (${analysis.rubricEvaluation.percentage}%).`,
      { font: fonts.bold }
    );
    report.drawParagraph(analysis.rubricEvaluation.teacherStyleFeedback, {
      color: colors.muted
    });
    report.drawList(
      analysis.rubricEvaluation.criteria.map(
        (criterion) =>
          `${criterion.name}: ${criterion.awardedMarks}/${criterion.maxMarks}. ${criterion.feedback}`
      ),
      "No rubric criteria were available.",
      colors.violet
    );
  }

  report.drawBox(
    "Honesty Notice",
    "MirrorMind is a reasoning aid, not a final judgment. It retrieves and classifies relevant evidence, but it does not prove a claim. Possible fallacies are suggestions, not definitive labels.",
    colors.amber
  );
  report.drawFooter();

  const bytes = await doc.save({ useObjectStreams: false });
  const buffer = bytes.buffer.slice(
    bytes.byteOffset,
    bytes.byteOffset + bytes.byteLength
  ) as ArrayBuffer;
  return new Blob([buffer], { type: "application/pdf" });
}
