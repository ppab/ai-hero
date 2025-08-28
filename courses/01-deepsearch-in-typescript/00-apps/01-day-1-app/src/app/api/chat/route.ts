import type { Message } from "ai";
import {
  createDataStreamResponse,
  appendResponseMessages,
} from "ai";
import { auth } from "~/server/auth";
import { upsertChat } from "~/server/db/queries";
import { eq } from "drizzle-orm";
import { db } from "~/server/db";
import { chats } from "~/server/db/schema";
import { env } from "~/env";
import {Langfuse} from "langfuse";
import { streamFromDeepSearch } from "../../../deep-search.ts";
import { checkRateLimit, recordRateLimit } from "~/server/rate-limit/rate-limit.ts";
import { createReportInsights } from "../../../services/report-insights.ts";
export const maxDuration = 60;

const langfuse = new Langfuse({
  environment: env.NODE_ENV,
});

// Rate limit configuration
const rateLimitConfig = {
  maxRequests: 5,
  maxRetries: 3,
  windowMs: 30_000, // 20 seconds
  keyPrefix: "chat",
};


async function streamRateLimitWait(
  dataStream: any,
  rateLimitCheck: { allowed: boolean; resetTime: number; retry: () => Promise<boolean> }
): Promise<boolean> {
  if (rateLimitCheck.allowed) {
    return true;
  }

  console.log("Rate limit exceeded, streaming countdown...");
  
  // Send periodic updates while waiting
  const updateInterval = setInterval(() => {
    const remaining = Math.max(0, Math.ceil((rateLimitCheck.resetTime - Date.now()) / 1000));
    if (remaining > 0) {
      dataStream.writeData({
        type: "RATE_LIMIT_UPDATE",
        timeRemaining: remaining
      });
    }
  }, 1000);

  try {
    // Wait for rate limit to clear
    const isAllowed = await rateLimitCheck.retry();
    
    clearInterval(updateInterval);
    
    if (isAllowed) {
      // Send final update that rate limit is cleared
      dataStream.writeData({
        type: "RATE_LIMIT_CLEARED"
      });
      return true;
    } else {
      // Send final update that rate limit failed
      dataStream.writeData({
        type: "RATE_LIMIT_FAILED",
        message: "Rate limit exceeded - please try again later"
      });
      return false;
    }
  } catch (error) {
    clearInterval(updateInterval);
    console.error("Rate limit wait failed:", error);
    dataStream.writeData({
      type: "RATE_LIMIT_FAILED",
      message: "Rate limit check failed"
    });
    return false;
  }
}

export async function POST(request: Request) {
  const session = await auth();

  if (!session) {
    return new Response("Unauthorized", { status: 401 });
  }




  const trace = langfuse.trace({
    name: "chat",
    userId: session.user.id,
  });


  const body = (await request.json()) as {
    messages: Array<Message>;
    chatId: string;
    isNewChat:boolean
  };

  const { messages, chatId,isNewChat } = body;

   if (!messages.length) {
    return new Response("No messages provided", { status: 400 });
  }

  // If no chatId is provided, create a new chat with the user's message
  if (isNewChat) {
    const createChatSpan = trace.span({
      name: "create-new-chat",
      input: {
        userId: session.user.id,
        title: messages[messages.length - 1]!.content.slice(0, 50),
        messages,
      },
    });
    await upsertChat({
      userId: session.user.id,
      chatId,
      title: messages[messages.length - 1]!.content.slice(0, 50) + "...",
      messages: messages, // Only save the user's message initially
    });
    createChatSpan.end({
      output: {
        chatId,
      },
    });
  } else {
    // Verify the chat belongs to the user

    const verifyChatSpan = trace.span({
      name: "verify-chat-ownership",
      input: {
        chatId,
        userId: session.user.id,
      },
    });
    const chat = await db.query.chats.findFirst({
      where: eq(chats.id, chatId),
    });

    const belongsToUser=chat?.userId === session.user.id;
    verifyChatSpan.end({
      output: {
        exists: !!chat,
        belongsToUser,
      },
    });
    if (!belongsToUser) {
      return new Response("Chat not found or unauthorized", { status: 404 });
    }
  }
// update trace with the chatId
  trace.update({
    sessionId: chatId,
  });
  return createDataStreamResponse({
    execute: async (dataStream) => {
      // Check rate limit inside the stream
      const rateLimitCheck = await checkRateLimit(rateLimitConfig);
      console.log("rateLimitCheck->", rateLimitCheck);
      
      // Always send current rate limit status immediately
      dataStream.writeData({
        type: "RATE_LIMIT_INFO",
        remaining: rateLimitCheck.remaining,
        resetTime: rateLimitCheck.resetTime,
        totalHits: rateLimitCheck.totalHits,
        maxRequests: rateLimitConfig.maxRequests,
      });

      // Handle rate limiting with streaming updates
      const rateLimitPassed = await streamRateLimitWait(dataStream, rateLimitCheck);
      
      if (!rateLimitPassed) {
        // Rate limit failed, end the stream
        return;
      }

      // Record the request after successful rate limit check
      await recordRateLimit(rateLimitConfig);

      // If this is a new chat, send the chat ID to the frontend
      if (isNewChat) {
        dataStream.writeData({
          type: "NEW_CHAT_CREATED",
          chatId: chatId,
        });
      }


      const result = createReportInsights({
        messages,
        onFinish: async ({ response }) => {
          // Merge the existing messages with the response messages
          const updatedMessages = appendResponseMessages({
            messages,
            responseMessages: response.messages,
          });

          const lastMessage = messages[messages.length - 1];
          if (!lastMessage) {
            return;
          }

          // Save the complete chat history
          await upsertChat({
            userId: session.user.id,
            chatId,
            title: lastMessage.content.slice(0, 50) + "...",
            messages: updatedMessages,
          });

          await langfuse.flushAsync();
        },
        telemetry: {
          isEnabled: true,
          functionId: `agent`,
          metadata: {
            langfuseTraceId: trace.id,
          },
        },
      });
      result.mergeIntoDataStream(dataStream);
    },
    onError: (e) => {
      console.error(e);
      return "Oops, an error occurred!";
    },
  });
}