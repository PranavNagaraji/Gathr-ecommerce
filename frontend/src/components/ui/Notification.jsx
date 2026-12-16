"use client";

import toast from "react-hot-toast";
import { motion } from "framer-motion";
import { CheckCircle2, XCircle, AlertCircle, Info, X } from "lucide-react";
import { EASE } from "@/components/motion/tokens";

// One toast look for every role: popover surface, semantic icon, 3px accent bar.
const ROLES = {
  success: { Icon: CheckCircle2, color: "var(--success)" },
  error: { Icon: XCircle, color: "var(--destructive)" },
  info: { Icon: Info, color: "var(--info)" },
  warning: { Icon: AlertCircle, color: "var(--warning)" },
};

function renderToast(kind, message) {
  const { Icon, color } = ROLES[kind];
  toast.custom((t) => (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0, transition: { duration: 0.22, ease: EASE.enter } }}
      exit={{ opacity: 0, y: -8, transition: { duration: 0.16, ease: EASE.exit } }}
      role={kind === "error" ? "alert" : "status"}
      className="relative max-w-md w-full overflow-hidden bg-[var(--popover)] text-[var(--popover-foreground)] border border-[var(--border)] shadow-lg rounded-xl pointer-events-auto flex items-center py-3 pl-4 pr-2 gap-3"
    >
      <span aria-hidden="true" className="absolute inset-y-0 left-0 w-[3px]" style={{ background: color }} />
      <Icon className="shrink-0 w-5 h-5" style={{ color }} aria-hidden="true" />
      <div className="flex-1 text-sm font-medium">{message}</div>
      <button
        type="button"
        onClick={() => toast.dismiss(t.id)}
        aria-label="Dismiss notification"
        className="icon-btn h-7 w-7"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </motion.div>
  ));
}

export const showToast = {
  success: (message) => renderToast("success", message),
  error: (message) => renderToast("error", message),
  info: (message) => renderToast("info", message),
  warning: (message) => renderToast("warning", message),
};
