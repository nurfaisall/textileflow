"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { cx } from "@/lib/utils";
import { IconCheck, IconInfo, IconWarn, IconX } from "@/components/icons";

type ToastKind = "success" | "error" | "warn" | "info";

type Toast = {
  id: string;
  kind: ToastKind;
  msg: ReactNode;
  duration: number;
};

type ToastApi = {
  success: (msg: ReactNode, opts?: { duration?: number }) => void;
  error: (msg: ReactNode, opts?: { duration?: number }) => void;
  warn: (msg: ReactNode, opts?: { duration?: number }) => void;
  info: (msg: ReactNode, opts?: { duration?: number }) => void;
  dismiss: (id: string) => void;
};

const Ctx = createContext<ToastApi | null>(null);

export function useToast(): ToastApi {
  const v = useContext(Ctx);
  if (!v) throw new Error("useToast must be used inside <ToastHost>");
  return v;
}

export function ToastHost({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const push = useCallback(
    (kind: ToastKind, msg: ReactNode, opts?: { duration?: number }) => {
      const id = Math.random().toString(36).slice(2);
      const duration = opts?.duration ?? (kind === "error" ? 8000 : 4000);
      setToasts((prev) => [...prev, { id, kind, msg, duration }]);
      if (duration > 0) setTimeout(() => dismiss(id), duration);
    },
    [dismiss],
  );

  const api = useMemo<ToastApi>(
    () => ({
      success: (msg, opts) => push("success", msg, opts),
      error: (msg, opts) => push("error", msg, opts),
      warn: (msg, opts) => push("warn", msg, opts),
      info: (msg, opts) => push("info", msg, opts),
      dismiss,
    }),
    [push, dismiss],
  );

  return (
    <Ctx.Provider value={api}>
      {children}
      <div className="fixed top-4 right-4 z-[60] space-y-2 w-[360px] pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={cx(
              "toast-in flex items-start gap-2 rounded-lg ring-1 shadow-lg px-3.5 py-3 text-[13px] bg-white pointer-events-auto",
              t.kind === "success" && "ring-emerald-200",
              t.kind === "error" && "ring-rose-200",
              t.kind === "warn" && "ring-amber-200",
              t.kind === "info" && "ring-slate-200",
            )}
          >
            <span
              className={cx(
                "mt-0.5",
                t.kind === "success" && "text-emerald-600",
                t.kind === "error" && "text-rose-600",
                t.kind === "warn" && "text-amber-600",
                t.kind === "info" && "text-brand-600",
              )}
            >
              {t.kind === "success" && <IconCheck size={16} />}
              {t.kind === "error" && <IconX size={16} />}
              {t.kind === "warn" && <IconWarn size={16} />}
              {t.kind === "info" && <IconInfo size={16} />}
            </span>
            <div className="flex-1 leading-snug text-slate-700">{t.msg}</div>
            <button
              className="text-slate-400 hover:text-slate-700"
              onClick={() => dismiss(t.id)}
              aria-label="Tutup notifikasi"
            >
              <IconX size={14} />
            </button>
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}

type ConfirmOptions = {
  title: string;
  body: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
};

type ConfirmFn = (opts: ConfirmOptions) => Promise<boolean>;

const ConfirmCtx = createContext<ConfirmFn | null>(null);

export function useConfirm(): ConfirmFn {
  const v = useContext(ConfirmCtx);
  if (!v) throw new Error("useConfirm must be used inside <ConfirmHost>");
  return v;
}

export function ConfirmHost({ children }: { children: ReactNode }) {
  const [opts, setOpts] = useState<ConfirmOptions | null>(null);
  const resolver = useRef<((v: boolean) => void) | null>(null);

  const ask = useCallback<ConfirmFn>((o) => {
    setOpts(o);
    return new Promise<boolean>((resolve) => {
      resolver.current = resolve;
    });
  }, []);

  const finish = (ok: boolean) => {
    resolver.current?.(ok);
    resolver.current = null;
    setOpts(null);
  };

  return (
    <ConfirmCtx.Provider value={ask}>
      {children}
      {opts ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-slate-900/40 backdrop-blur-sm"
          onClick={() => finish(false)}
        >
          <div
            className="bg-white w-full max-w-md rounded-xl shadow-2xl ring-1 ring-slate-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3 border-b border-slate-200">
              <h3 className="text-[15px] font-semibold text-slate-900">{opts.title}</h3>
            </div>
            <div className="px-5 py-4">
              <p className="text-[13px] text-slate-600 leading-relaxed">{opts.body}</p>
            </div>
            <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex justify-end gap-2">
              <button
                onClick={() => finish(false)}
                className="h-8 px-3 text-[13px] font-medium rounded-md bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50"
              >
                {opts.cancelLabel ?? "Batal"}
              </button>
              <button
                onClick={() => finish(true)}
                className={cx(
                  "h-8 px-3 text-[13px] font-medium rounded-md text-white",
                  opts.danger ? "bg-rose-600 hover:bg-rose-700" : "bg-brand-600 hover:bg-brand-700",
                )}
              >
                {opts.confirmLabel ?? "Ya, lanjutkan"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </ConfirmCtx.Provider>
  );
}
