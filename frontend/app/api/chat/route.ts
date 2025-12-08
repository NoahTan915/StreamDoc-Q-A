import { openai } from "@ai-sdk/openai";
import { streamText, convertToModelMessages } from "ai";

const FASTAPI_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

const SYSTEM_PROMPT = `You are a helpful assistant that answers questions based on the provided document context.
Use ONLY the context below to answer. If the context does not contain enough information,
say so clearly — do not make up facts.

When referencing information, mention the source document name if available.
Answer in the same language as the user's question.`;

interface ContextChunk {
  document: string;
  source: string;
  score: number;
}

async function fetchContext(
  message: string,
  topK = 5,
  sources?: string[],
): Promise<{ context: ContextChunk[]; sources: string[] }> {
  const res = await fetch(`${FASTAPI_URL}/search`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, top_k: topK, sources: sources ?? null }),
  });

  if (!res.ok) {
    return { context: [], sources: [] };
  }

  return res.json();
}

function buildContextBlock(chunks: ContextChunk[]): string {
  if (chunks.length === 0) {
    return "(No documents have been indexed yet. Please upload a PDF first.)";
  }

  return chunks
    .map(
      (c) =>
        `[Source: ${c.source} | Relevance: ${c.score.toFixed(2)}]\n${c.document}`
    )
    .join("\n\n---\n\n");
}

export async function POST(req: Request) {
  const { messages, sources } = await req.json();

  // Extract user text from the last user message for RAG context retrieval
  const lastUserMessage = [...messages]
    .reverse()
    .find(
      (m: { role: string }) => m.role === "user"
    );

  const userText = lastUserMessage?.parts
    ?.filter((p: { type: string }) => p.type === "text")
    .map((p: { text: string }) => p.text)
    .join(" ") ?? "";

  const { context } = await fetchContext(userText, 5, sources);
  const contextBlock = buildContextBlock(context);
  const systemPrompt = `${SYSTEM_PROMPT}\n\n## Document Context\n\n${contextBlock}`;

  // Convert UIMessages (parts format) to ModelMessages (content format) for streamText
  const modelMessages = await convertToModelMessages(messages);

  const result = streamText({
    model: openai("gpt-5.4-mini"),
    system: systemPrompt,
    messages: modelMessages,
  });

  return result.toUIMessageStreamResponse();
}
