import type { Message } from "ai";
import {
  streamText,
  createDataStreamResponse,
} from "ai";
import { model } from "~/model";
import { auth } from "~/server/auth";
import { searchSerper } from "~/serper.ts";
import { z } from "zod";

export const maxDuration = 60;

export async function POST(request: Request) {
  const session = await auth();
  
  if (!session?.user) {
    return new Response("Unauthorized", { status: 401 });
  }

  const body = (await request.json()) as {
    messages: Array<Message>;
  };

  return createDataStreamResponse({
    execute: async (dataStream) => {
      const { messages } = body;

      const result = streamText({
        model,
        messages,
        maxSteps:10,
        system:`You are a helpful AI assistant that always searches the web for current information to provide accurate, up-to-date responses. 

IMPORTANT INSTRUCTIONS:
1. Always use the searchWeb tool before providing answers, especially for:
   - Current events, news, or recent developments
   - Factual information that may change over time
   - Technical documentation or software updates
   - Statistics, data, or research findings
   - Any topic where accuracy and recency matter

2. Always cite your sources using inline links in markdown format: [text](url)
   - Include relevant links throughout your response
   - Use the actual URLs from your search results
   - Make link text descriptive and contextual
   - Format ALL URLs as clickable markdown links, never show raw URLs
   - Example: [OpenAI announces GPT-4](https://openai.com/gpt-4) instead of https://openai.com/gpt-4

3. If you cannot find current information through search, clearly state this limitation

4. Provide comprehensive, well-researched answers based on your search findings`,
        tools: {
          searchWeb: {
            parameters: z.object({
              query: z.string().describe("The query to search the web for"),
            }),
            execute: async ({ query }, { abortSignal }) => {
              const results = await searchSerper(
                { q: query, num: 10 },
                abortSignal,
              );

              return results.organic.map((result) => ({
                title: result.title,
                link: result.link,
                snippet: result.snippet,
              }));
            },
          },
        }
      });

      result.mergeIntoDataStream(dataStream);
    },
    onError: (e) => {
      console.error(e);
      return "Oops, an error occured!";
    },
  });
}