"use client";
import { Badge } from "@/components/ui/badge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";
import {
  CheckCircleIcon,
  ChevronDownIcon,
  CircleIcon,
  ClockIcon,
  WrenchIcon,
  XCircleIcon,
} from "lucide-react";
import { isValidElement } from "react";
import { CodeBlock } from "./code-block";
export const Tool = ({ className, ...props }) => (
  <Collapsible
    className={cn(
      "group not-prose my-3 w-full rounded-2xl border border-primary/25 bg-card/80 p-0 shadow-sm overflow-hidden transition-all hover:border-primary/40",
      className,
    )}
    {...props}
  />
);
const statusLabels = {
  "approval-requested": "Awaiting Approval",
  "approval-responded": "Responded",
  "input-available": "Running",
  "input-streaming": "Pending",
  "output-available": "Completed",
  "output-denied": "Denied",
  "output-error": "Error",
};
const statusIcons = {
  "approval-requested": <ClockIcon className="size-3.5 text-yellow-600" />,
  "approval-responded": <CheckCircleIcon className="size-3.5 text-blue-600" />,
  "input-available": <ClockIcon className="size-3.5 animate-pulse text-amber-500" />,
  "input-streaming": <CircleIcon className="size-3.5" />,
  "output-available": <CheckCircleIcon className="size-3.5 text-emerald-500" />,
  "output-denied": <XCircleIcon className="size-3.5 text-orange-600" />,
  "output-error": <XCircleIcon className="size-3.5 text-red-600" />,
};
export const getStatusBadge = (status) => (
  <Badge className="gap-1.5 rounded-full text-[10px] font-medium px-2 py-0.5" variant="secondary">
    {statusIcons[status]}
    {statusLabels[status] ?? status}
  </Badge>
);
export const ToolHeader = ({ className, title, type, state, toolName, ...props }) => {
  const derivedName = type === "dynamic-tool" ? toolName : (type || "").replace(/^tool-/, "");
  return (
    <CollapsibleTrigger
      className={cn("flex w-full items-center justify-between gap-3 p-3 bg-muted/30 hover:bg-muted/50 transition-colors border-b border-border/50", className)}
      {...props}
    >
      <div className="flex items-center gap-2.5">
        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 text-primary font-bold shrink-0">
          <WrenchIcon className="size-3.5" />
        </div>
        <div className="flex flex-col text-left">
          <span className="font-semibold text-xs text-foreground tracking-tight">{title ?? derivedName ?? "Tool Execution"}</span>
          <span className="text-[10px] text-muted-foreground font-mono">Tool Call</span>
        </div>
        {state ? getStatusBadge(state) : null}
      </div>
      <ChevronDownIcon className="size-4 text-muted-foreground transition-transform group-data-[state=open]:rotate-180" />
    </CollapsibleTrigger>
  );
};
export const ToolContent = ({ className, ...props }) => (
  <CollapsibleContent
    className={cn(
      "data-[state=closed]:fade-out-0 data-[state=closed]:slide-out-to-top-2 data-[state=open]:slide-in-from-top-2 space-y-3 p-3.5 text-popover-foreground outline-none data-[state=closed]:animate-out data-[state=open]:animate-in",
      className,
    )}
    {...props}
  />
);
export const ToolInput = ({ className, input, ...props }) => (
  <div className={cn("space-y-1.5 overflow-hidden", className)} {...props}>
    <h4 className="font-semibold text-muted-foreground text-[10px] uppercase tracking-wider">
      Parameters
    </h4>
    <div className="rounded-xl bg-muted/50 p-2 border border-border/40 font-mono text-xs overflow-x-auto">
      <CodeBlock code={typeof input === "object" ? JSON.stringify(input, null, 2) : String(input)} language="json" />
    </div>
  </div>
);
export const ToolOutput = ({ className, output, errorText, ...props }) => {
  if (!(output || errorText)) {
    return null;
  }
  let Output = <div>{output}</div>;
  if (typeof output === "object" && !isValidElement(output)) {
    Output = <CodeBlock code={JSON.stringify(output, null, 2)} language="json" />;
  } else if (typeof output === "string") {
    Output = <CodeBlock code={output} language="json" />;
  }
  return (
    <div className={cn("space-y-1.5", className)} {...props}>
      <h4 className="font-semibold text-muted-foreground text-[10px] uppercase tracking-wider">
        {errorText ? "Error" : "Result"}
      </h4>
      <div
        className={cn(
          "overflow-x-auto rounded-xl p-2 font-mono text-xs border border-border/40 [&_table]:w-full",
          errorText ? "bg-destructive/10 text-destructive border-destructive/30" : "bg-muted/50 text-foreground",
        )}
      >
        {errorText && <div className="p-1">{errorText}</div>}
        {Output}
      </div>
    </div>
  );
};

export const ToolCallCard = ({ name = "Tool Call", input, output, rawContent, className }) => (
  <div className={cn("group not-prose my-3 w-full rounded-2xl border border-primary/25 bg-card/80 p-3.5 shadow-sm space-y-2.5 overflow-hidden", className)}>
    <div className="flex items-center justify-between border-b border-border/50 pb-2.5">
      <div className="flex items-center gap-2.5">
        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 text-primary font-bold shrink-0">
          <WrenchIcon className="size-3.5" />
        </div>
        <div className="flex flex-col text-left">
          <h4 className="font-semibold text-xs text-foreground tracking-tight capitalize">{name}</h4>
          <span className="text-[10px] text-muted-foreground font-mono">Tool Call Event</span>
        </div>
      </div>
      <Badge variant="outline" className="text-[10px] font-mono bg-primary/10 text-primary border-primary/30 rounded-full px-2.5 py-0.5">
        Tool Execution
      </Badge>
    </div>
    {input && (
      <div className="space-y-1">
        <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Parameters</span>
        <div className="rounded-xl bg-muted/60 p-2.5 border border-border/50 overflow-x-auto text-xs font-mono text-foreground">
          {typeof input === "object" ? JSON.stringify(input, null, 2) : String(input)}
        </div>
      </div>
    )}
    {output && (
      <div className="space-y-1">
        <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Result / Output</span>
        <div className="rounded-xl bg-muted/60 p-2.5 border border-border/50 overflow-x-auto text-xs font-mono text-foreground">
          {typeof output === "object" ? JSON.stringify(output, null, 2) : String(output)}
        </div>
      </div>
    )}
    {rawContent && !input && !output && (
      <div className="rounded-xl bg-muted/60 p-2.5 border border-border/50 overflow-x-auto text-xs font-mono text-foreground">
        {rawContent}
      </div>
    )}
  </div>
);
