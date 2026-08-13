import { useState, useEffect, memo } from "react";
import { MessageResponse } from "@/components/ai-elements/message";
import { ToolCallCard } from "@/components/ai-elements/tool";

function renderTextOrToolCalls(content, isStreaming, currentLength) {
  if (!content) return null;

  // Pattern to match <tool call>...</tool call> or <tool_call>...</tool_call> or <tool call .../>
  const toolCallRegex = /(<(?:tool call|tool_call)[^>]*>[\s\S]*?<\/(?:tool call|tool_call)>|<(?:tool call|tool_call)[^>]*\/>)/gi;

  if (!toolCallRegex.test(content)) {
    const textToShow = isStreaming ? content.slice(0, currentLength) : content;
    return <MessageResponse>{textToShow}</MessageResponse>;
  }

  // If text contains tool call tags, split into segments
  const parts = content.split(/(<(?:tool call|tool_call)[^>]*>[\s\S]*?<\/(?:tool call|tool_call)>|<(?:tool call|tool_call)[^>]*\/>)/gi);

  let accumulatedChars = 0;

  return (
    <div className="space-y-2">
      {parts.map((part, idx) => {
        if (!part) return null;

        const isToolTag = /^<(?:tool call|tool_call)/i.test(part);

        if (isToolTag) {
          const innerMatch = part.match(/^<(?:tool call|tool_call)[^>]*>([\s\S]*?)<\/(?:tool call|tool_call)>/i);
          const rawContent = innerMatch ? innerMatch[1].trim() : part.replace(/^<[^>]+>|<[^>]+>$/g, "").trim();

          let name = "Tool Execution";
          let input = null;

          try {
            const parsed = JSON.parse(rawContent);
            if (parsed.name || parsed.tool) name = parsed.name || parsed.tool;
            if (parsed.input || parsed.parameters || parsed.args) input = parsed.input || parsed.parameters || parsed.args;
          } catch {
            const fnMatch = rawContent.match(/^([a-zA-Z0-9_]+)\(([\s\S]*)\)$/);
            if (fnMatch) {
              name = fnMatch[1];
              try {
                input = JSON.parse(fnMatch[2]);
              } catch {
                input = fnMatch[2];
              }
            }
          }

          return (
            <ToolCallCard
              key={`tool-tag-${idx}`}
              name={name}
              input={input}
              rawContent={!input ? rawContent : undefined}
            />
          );
        }

        if (isStreaming) {
          const segmentStart = accumulatedChars;
          accumulatedChars += part.length;

          if (currentLength <= segmentStart) return null;
          const segmentLength = Math.min(part.length, currentLength - segmentStart);
          const visiblePart = part.slice(0, segmentLength);

          return <MessageResponse key={`text-part-${idx}`}>{visiblePart}</MessageResponse>;
        }

        return <MessageResponse key={`text-part-${idx}`}>{part}</MessageResponse>;
      })}
    </div>
  );
}

/**
 * Renders response text or tool calls.
 * - Disables typing animation for past/saved messages (streaming=false) -> instant static render.
 * - Smooth consistent typing speed for live stream without acceleration artifacts.
 * - No blinking cursor indicator.
 */
export const TypingText = memo(function TypingText({ text = "", streaming = false }) {
  const [displayedLength, setDisplayedLength] = useState(() => (streaming ? 0 : text.length));

  useEffect(() => {
    if (!streaming) {
      setDisplayedLength(text.length);
      return;
    }

    if (displayedLength < text.length) {
      const STEP = 6; // Optimized throughput for fast model responses
      const timer = setTimeout(() => {
        setDisplayedLength((prev) => Math.min(prev + STEP, text.length));
      }, 12);
      return () => clearTimeout(timer);
    }
  }, [text, streaming, displayedLength]);

  const currentLen = streaming ? Math.min(displayedLength, text.length) : text.length;

  return renderTextOrToolCalls(text, streaming, currentLen);
});
