import { useEffect, useState } from "react";
import { BiCheck } from "react-icons/bi";

// Copies `email` and crossfades the label to "Copied" through a 4px blur.
// The blur is dropped under prefers-reduced-motion, leaving a plain swap.
export const useCopyEmail = (email, fallbackHref) => {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return undefined;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
    } catch {
      window.location.href = fallbackHref ?? `mailto:${email}`;
    }
  };

  return { copied, copy };
};

const swapClasses =
  "col-start-1 row-start-1 inline-flex items-center gap-2 transition-[opacity,filter] duration-150 ease-out motion-reduce:transition-none motion-reduce:blur-none";

export const CopySwap = ({
  copied,
  children,
  copiedLabel = "Copied",
  iconClassName = "size-4",
  align = "justify-center",
}) => (
  <span className="inline-grid">
    <span
      aria-hidden={copied}
      className={`${swapClasses} ${align} ${copied ? "opacity-0 blur-[4px]" : "opacity-100 blur-0"}`}
    >
      {children}
    </span>
    <span
      aria-hidden={!copied}
      className={`${swapClasses} ${align} ${copied ? "opacity-100 blur-0" : "opacity-0 blur-[4px]"}`}
    >
      <BiCheck className={iconClassName} />
      {copiedLabel}
    </span>
  </span>
);

const CopyEmailButton = ({ email, label = "Copy email", className = "" }) => {
  const { copied, copy } = useCopyEmail(email);

  return (
    <button type="button" onClick={copy} className={className}>
      <CopySwap copied={copied}>{label}</CopySwap>
      <span aria-live="polite" className="sr-only">
        {copied ? "Email copied" : ""}
      </span>
    </button>
  );
};

export default CopyEmailButton;
