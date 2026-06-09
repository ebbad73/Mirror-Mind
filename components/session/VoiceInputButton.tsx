"use client";

import { useRef, useState } from "react";
import { Mic, Square } from "lucide-react";
import { Button } from "@/components/ui/button";

export function VoiceInputButton({
  onTranscript
}: {
  onTranscript: (transcript: string) => void;
}) {
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [error, setError] = useState("");
  const [interimText, setInterimText] = useState("");

  function startListening() {
    const Recognition =
      window.SpeechRecognition ?? window.webkitSpeechRecognition;

    if (!Recognition) {
      setError("Voice transcription is not available in this browser.");
      return;
    }

    const recognition = new Recognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";
    recognitionRef.current = recognition;
    setError("");

    recognition.onresult = (event) => {
      let finalTranscript = "";
      let interimTranscript = "";
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const transcript = event.results[index][0].transcript;
        if (event.results[index].isFinal) {
          finalTranscript += transcript;
        } else {
          interimTranscript += transcript;
        }
      }
      setInterimText(interimTranscript.trim());
      if (finalTranscript.trim()) onTranscript(finalTranscript.trim());
    };

    recognition.onerror = (event) => {
      setError(`Voice input stopped: ${event.error}`);
      setIsListening(false);
      setInterimText("");
    };

    recognition.onend = () => {
      setIsListening(false);
      setInterimText("");
    };
    recognition.start();
    setIsListening(true);
  }

  function stopListening() {
    recognitionRef.current?.stop();
    setIsListening(false);
  }

  return (
    <div className="space-y-2">
      <Button
        type="button"
        variant="secondary"
        size="sm"
        onClick={isListening ? stopListening : startListening}
      >
        {isListening ? <Square className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
        {isListening ? "Stop recording" : "Record voice"}
      </Button>
      {error && <p className="text-xs text-amber-200">{error}</p>}
      {interimText && (
        <p className="text-xs text-muted-foreground">Hearing: {interimText}</p>
      )}
    </div>
  );
}
