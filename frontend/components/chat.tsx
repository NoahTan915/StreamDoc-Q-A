"use client";

import { useChat } from "@ai-sdk/react";
import { useState, useEffect, useRef } from "react";
import { Send, Bot, User, Loader2, FileText, Plus, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import type { UIMessage } from "@ai-sdk/react";

export function Chat({ 
  selectedSources,
  onMenuClick 
}: { 
  selectedSources: string[];
  onMenuClick?: () => void;
}) {
  const { messages, sendMessage, status, error } = useChat();
  const [input, setInput] = useState("");

  const scrollRef = useRef<HTMLDivElement>(null);

  const isLoading = status === "streaming" || status === "submitted";

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim() || isLoading) return;
    sendMessage(
      { text: input },
      {
        body: {
          sources: selectedSources.length > 0 ? selectedSources : undefined,
        },
      },
    );
    setInput("");
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  }

  return (
    <div className="flex flex-col h-full min-h-0 relative">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-border/5">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" className="md:hidden -ml-2 text-zinc-400 hover:text-zinc-200" onClick={onMenuClick}>
            <Menu className="size-5" />
          </Button>
          <div className="size-10 rounded-xl bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-500/20">
            <Bot className="size-6 text-white" />
          </div>
          <div>
            <h2 className="text-[15px] font-semibold text-zinc-100">AI Assistant</h2>
            <div className="flex items-center gap-1.5 text-[11px] text-zinc-500 font-medium">
              <div className="size-1.5 rounded-full bg-emerald-500" />
              RAG Active
              <span className="text-zinc-700 mx-1">•</span>
              {selectedSources.length > 0 ? (
                <span className="text-blue-400">Context: {selectedSources.length} document(s)</span>
              ) : (
                <span>Context: All documents</span>
              )}
            </div>
          </div>
        </div>
        <Button variant="ghost" size="icon" className="text-zinc-400 hover:text-zinc-200">
          <Plus className="size-5" />
        </Button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-6 py-6 min-h-0" ref={scrollRef}>
        {messages.length === 0 ? (
          <EmptyState 
            selectedCount={selectedSources.length}
            onSuggestion={(text) => {
              sendMessage(
                { text },
                {
                  body: {
                    sources: selectedSources.length > 0 ? selectedSources : undefined,
                  },
                },
              );
            }} 
          />
        ) : (
          <div className="space-y-6">
            {messages.map((message) => (
              <MessageBubble key={message.id} message={message} />
            ))}

            {isLoading &&
              messages[messages.length - 1]?.role === "user" && (
                <div className="flex items-start gap-4">
                  <Avatar className="size-8 shrink-0">
                    <AvatarFallback className="bg-blue-600 text-white text-xs">
                      <Bot className="size-4" />
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex items-center gap-2 rounded-2xl rounded-tl-sm bg-[#1A1A1D] px-4 py-3 text-sm text-zinc-400 border border-white/5">
                    <Loader2 className="size-4 animate-spin" />
                    Thinking…
                  </div>
                </div>
              )}
          </div>
        )}
      </div>

      {/* Error */}
      {error && (
        <div className="px-6 mb-4">
          <div className="rounded-lg bg-destructive/10 border border-destructive/20 px-4 py-3 text-sm text-destructive">
            {error.message}
          </div>
        </div>
      )}

      {/* Input */}
      <div className="px-6 pb-6 pt-2">
        <form
          onSubmit={handleSubmit}
          className="relative flex items-end gap-3 rounded-2xl bg-[#1A1A1D] border border-white/5 p-1"
        >
          <Textarea
            id="chat-input"
            placeholder="Ask a question about your documents..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKeyDown}
            rows={1}
            className="min-h-[44px] max-h-[160px] resize-none bg-transparent border-none focus-visible:ring-0 px-4 py-3 text-sm text-zinc-200 placeholder:text-zinc-600 shadow-none"
          />
          <Button
            type="submit"
            size="icon"
            disabled={!input.trim() || isLoading}
            className="size-10 shrink-0 rounded-xl bg-blue-600 hover:bg-blue-700 text-white mb-1 mr-1"
          >
            {isLoading ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Send className="size-4 ml-0.5" />
            )}
          </Button>
        </form>
        <p className="text-center text-[10px] text-zinc-600 mt-3">
          AI can make mistakes. Verify important information.
        </p>
      </div>
    </div>
  );
}

function EmptyState({ 
  onSuggestion, 
  selectedCount 
}: { 
  onSuggestion: (text: string) => void,
  selectedCount: number 
}) {
  const suggestions = [
    "Summarize the document",
    "What are the key findings?",
    "Explain the methodology",
  ];

  return (
    <div className="flex flex-col items-center justify-center h-full min-h-[60vh] gap-4 text-center">
      <div className="size-16 rounded-2xl bg-[#1A1A1D] border border-white/5 flex items-center justify-center">
        <Bot className="size-8 text-blue-500" />
      </div>
      <div className="space-y-2">
        <h2 className="text-xl font-semibold text-zinc-200 tracking-tight">
          AI Assistant
        </h2>
        <p className="text-sm text-zinc-500 max-w-md mx-auto">
          {selectedCount > 0 ? (
            <>
              You have selected <span className="text-blue-400 font-medium">{selectedCount} document(s)</span>. Ask a question, and I'll search through them to find the answer.
            </>
          ) : (
            <>
              Ask questions about your uploaded documents. I will search through the entire knowledge base to find answers. Select specific documents in the Knowledge Base tab to narrow the search.
            </>
          )}
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2 mt-2">
        {suggestions.map((text) => (
          <Badge
            key={text}
            variant="outline"
            className="cursor-pointer text-xs px-3 py-1.5 hover:bg-white/5 border-white/5 text-zinc-400 hover:text-zinc-200 transition-colors bg-[#1A1A1D]"
            onClick={() => onSuggestion(text)}
          >
            {text}
          </Badge>
        ))}
      </div>
    </div>
  );
}

import ReactMarkdown from 'react-markdown';

function getMessageText(message: UIMessage): string {
  return message.parts
    .filter((p): p is { type: "text"; text: string } => p.type === "text")
    .map((p) => p.text)
    .join("");
}

function MessageBubble({ message }: { message: UIMessage }) {
  const isUser = message.role === "user";
  const text = getMessageText(message);

  return (
    <div
      className={`flex items-start gap-4 ${isUser ? "flex-row-reverse" : ""}`}
    >
      <Avatar className="size-8 shrink-0">
        <AvatarFallback
          className={
            isUser
              ? "bg-purple-600 text-white text-xs"
              : "bg-blue-600 text-white text-xs"
          }
        >
          {isUser ? <User className="size-4" /> : <Bot className="size-4" />}
        </AvatarFallback>
      </Avatar>

      <div
        className={`max-w-[85%] rounded-2xl px-5 py-3.5 text-sm leading-relaxed border ${isUser
            ? "rounded-tr-sm bg-blue-600 text-white border-blue-600 whitespace-pre-wrap"
            : "rounded-tl-sm bg-[#1A1A1D] text-zinc-300 border-white/5 prose prose-sm dark:prose-invert"
          }`}
      >
        {isUser ? (
          text
        ) : (
          <ReactMarkdown
            components={{
              p: ({ children }) => <p className="mb-3 last:mb-0 text-zinc-300">{children}</p>,
              ul: ({ children }) => <ul className="list-disc ml-4 mb-3 text-zinc-300">{children}</ul>,
              ol: ({ children }) => <ol className="list-decimal ml-4 mb-3 text-zinc-300">{children}</ol>,
              li: ({ children }) => <li className="mb-1">{children}</li>,
              strong: ({ children }) => <strong className="text-zinc-100 font-semibold">{children}</strong>,
              a: ({ href, children }) => (
                <a href={href} target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:text-blue-300 hover:underline">
                  {children}
                </a>
              ),
              code: ({ children }) => (
                <code className="bg-black/30 rounded-md px-1.5 py-0.5 text-xs font-mono text-zinc-200">
                  {children}
                </code>
              ),
            }}
          >
            {text}
          </ReactMarkdown>
        )}
      </div>
    </div>
  );
}
