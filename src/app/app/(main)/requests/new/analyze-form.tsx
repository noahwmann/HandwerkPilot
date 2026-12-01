"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Field, Textarea } from "@/components/ui/form";
import { Alert } from "@/components/ui/misc";
import { SubmitButton } from "@/components/ui/submit-button";
import { analyzeRequest, type AnalyzeState } from "../actions";

export function AnalyzeForm({ maxChars }: { maxChars: number }) {
  const [state, action] = useActionState<AnalyzeState, FormData>(analyzeRequest, {});
  const [len, setLen] = useState(0);
  return (
    <form action={action} className="space-y-4">
      {state.error && (
        <Alert variant="error">
          {state.error}{" "}
          <Link href="/app/offers/new" className="underline">Manuell erfassen</Link>
        </Alert>
      )}
      <Field label="Anfragetext" htmlFor="text" error={state.fieldErrors?.text} hint={`${len} / ${maxChars} Zeichen. Nur Text – keine Anhänge.`}>
        <Textarea
          id="text"
          name="text"
          required
          maxLength={maxChars}
          className="min-h-64"
          placeholder="z. B. „Hallo, wir möchten unser Wohnzimmer (5 x 4 m) streichen lassen …“"
          onChange={(e) => setLen(e.target.value.length)}
        />
      </Field>
      <SubmitButton pendingText="Analysiere …">Analysieren</SubmitButton>
    </form>
  );
}
