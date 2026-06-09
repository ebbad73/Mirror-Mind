"use client";

import { useMemo, useState } from "react";
import { Clipboard, Download, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createReportPdfBlobWithOptions, type PdfExportMode } from "@/lib/utils/pdf";
import type { AnalysisJson } from "@/lib/validation/schemas";

function buildReportText(analysis: AnalysisJson) {
  return [
    `MirrorMind final reasoning report`,
    ``,
    `Title: ${analysis.title}`,
    `Mode: ${analysis.mode}`,
    `Summary: ${analysis.summary}`,
    ``,
    `Main claim: ${analysis.mainClaim}`,
    ``,
    `Scores:`,
    `- Clarity: ${analysis.scores.clarity}/100`,
    `- Evidence: ${analysis.scores.evidence}/100`,
    `- Empathy: ${analysis.scores.empathy}/100`,
    `- Bias awareness: ${analysis.scores.biasAwareness}/100`,
    `- Counterargument handling: ${analysis.scores.counterargumentHandling}/100`,
    ``,
    `Strongest counterargument:`,
    analysis.strongestCounterargument.claim,
    ...analysis.strongestCounterargument.reasons.map((reason) => `- ${reason}`),
    `Why it matters: ${analysis.strongestCounterargument.whyItMatters}`,
    ``,
    `Evidence needed:`,
    ...analysis.evidenceNeeded.map((item) => `- ${item}`),
    ``,
    `Reflection questions:`,
    ...analysis.reflectionQuestions.map((item) => `- ${item}`),
    ``,
    `Evidence & citations:`,
    ...(analysis.citations?.sources.length
      ? analysis.citations.sources.map((source) => {
          const authors =
            source.authors.length === 0
              ? source.publisher
              : source.authors.length === 1
                ? source.authors[0]
                : `${source.authors[0]} et al.`;
          const year = source.year ? ` (${source.year})` : "";
          const doi = source.doi ? ` DOI: ${source.doi}.` : "";
          return `- [${source.stance}, ${source.credibility}, ${source.relevance}/100] ${authors}${year}. ${source.title}. ${source.publisher}.${doi} ${source.url}`;
        })
      : ["- No citations were available for this session."])
  ].join("\n");
}

export function ReportExportActions({ analysis }: { analysis: AnalysisJson }) {
  const [copied, setCopied] = useState(false);
  const [isSavingPdf, setIsSavingPdf] = useState(false);
  const reportText = useMemo(() => buildReportText(analysis), [analysis]);
  const fileBaseName = useMemo(
    () => analysis.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
    [analysis.title]
  );

  async function copyReport() {
    await navigator.clipboard.writeText(reportText);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  function downloadReport() {
    const blob = new Blob([reportText], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${fileBaseName || "mirrormind"}-report.txt`;
    link.click();
    URL.revokeObjectURL(url);
  }

  async function downloadPdfReport() {
    await downloadPdfReportMode("english");
  }

  async function downloadPdfReportMode(outputLanguage: PdfExportMode) {
    setIsSavingPdf(true);
    try {
      const blob = await createReportPdfBlobWithOptions(analysis, { outputLanguage });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${fileBaseName || "mirrormind"}-${outputLanguage}-report.pdf`;
      link.click();
      URL.revokeObjectURL(url);
    } finally {
      setIsSavingPdf(false);
    }
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Button
        type="button"
        variant="secondary"
        size="sm"
        onClick={downloadPdfReport}
        disabled={isSavingPdf}
      >
        <FileText className="h-4 w-4" />
        {isSavingPdf ? "Preparing PDF" : "Save PDF"}
      </Button>
      {analysis.languageProfile?.outputLanguage !== "english" && (
        <>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => downloadPdfReportMode("urdu")}
            disabled={isSavingPdf}
          >
            Urdu PDF
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => downloadPdfReportMode("bilingual")}
            disabled={isSavingPdf}
          >
            Bilingual PDF
          </Button>
        </>
      )}
      <Button type="button" variant="secondary" size="sm" onClick={copyReport}>
        <Clipboard className="h-4 w-4" />
        {copied ? "Copied" : "Copy report"}
      </Button>
      <Button type="button" variant="secondary" size="sm" onClick={downloadReport}>
        <Download className="h-4 w-4" />
        Download
      </Button>
    </div>
  );
}
