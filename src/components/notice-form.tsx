"use client";

import { useActionState, useState } from "react";
import { saveNotice, type SaveNoticeState } from "@/app/staff/actions";
import { NoticeBanner } from "@/components/notice-banner";
import { NOTICE_MAX_LENGTH, type Notice } from "@/lib/notice";

const initialState: SaveNoticeState = { status: "idle" };

const toneOptions = [
  { value: "info", label: "Information", hint: "Green bar, for things like holiday hours" },
  { value: "warning", label: "Important", hint: "Amber bar, for closures or urgent changes" },
] as const;

/** Staff editor for the clinic notice, with a live preview. */
export function NoticeForm({ current }: { current: Notice }) {
  const [state, formAction, isPending] = useActionState(saveNotice, initialState);
  const [message, setMessage] = useState(current.message);
  const [tone, setTone] = useState<Notice["tone"]>(current.tone);

  return (
    <form action={formAction} className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <div>
        <label htmlFor="message" className="block text-sm font-semibold text-slate-900">
          Notice text
        </label>
        <textarea
          id="message"
          name="message"
          rows={3}
          maxLength={NOTICE_MAX_LENGTH}
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          aria-describedby="message-hint"
          className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-slate-900 shadow-sm outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20"
        />
        <p id="message-hint" className="mt-1 text-sm text-slate-500">
          {message.length}/{NOTICE_MAX_LENGTH} characters. Leave it empty to show no notice.
        </p>
      </div>

      <fieldset>
        <legend className="text-sm font-semibold text-slate-900">Style</legend>
        <div className="mt-2 grid gap-3 sm:grid-cols-2">
          {toneOptions.map((option) => (
            <label
              key={option.value}
              className="flex cursor-pointer gap-3 rounded-lg border border-slate-300 p-3 has-checked:border-brand-600 has-checked:bg-brand-50"
            >
              <input
                type="radio"
                name="tone"
                value={option.value}
                checked={tone === option.value}
                onChange={() => setTone(option.value)}
                className="mt-1 accent-brand-700"
              />
              <span>
                <span className="block font-medium text-slate-900">{option.label}</span>
                <span className="block text-sm text-slate-500">{option.hint}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div>
        <p className="text-sm font-semibold text-slate-900">Preview</p>
        <div className="mt-2 overflow-hidden rounded-lg border border-slate-200">
          {message.trim() ? (
            <NoticeBanner notice={{ message: message.trim(), tone }} />
          ) : (
            <p className="px-4 py-2 text-sm text-slate-500">No notice will be shown.</p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={isPending}
          className="rounded-full bg-brand-700 px-6 py-2.5 font-semibold text-white shadow-sm transition hover:bg-brand-800 disabled:opacity-60"
        >
          {isPending ? "Saving…" : "Save notice"}
        </button>
        <p role="status" className="text-sm font-medium text-brand-800">
          {state.status === "saved" ? state.message : ""}
        </p>
      </div>
      {state.status === "error" && (
        <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {state.message}
        </p>
      )}
    </form>
  );
}
