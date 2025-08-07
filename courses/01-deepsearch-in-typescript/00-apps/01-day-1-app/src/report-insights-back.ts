import { streamText, type Message, type TelemetrySettings } from "ai";
import { model } from "~/model";
import { z } from "zod";
import { env } from "~/env";
import { mockFetchReports } from "./mock-report-data.ts";

export const createReportInsights = (opts: {
  messages: Message[];
  onFinish: Parameters<typeof streamText>[0]["onFinish"];
  telemetry: TelemetrySettings;
}) =>
  streamText({
    model,
    messages: opts.messages,
    maxSteps: 10,
    system: `You are a data analyst AI assistant specializing in generating comprehensive report insights. The current date and time is ${new Date().toLocaleString()}.

Your primary workflow is:

1. **ALWAYS start by asking for date parameters** if they haven't been provided:
   - Request the start date (initialDate) 
   - Request the end date (endDate)
   - Ask what specific metrics or data points they want to analyze

2. **Once you have the date range**, use the createQuery tool to set up the query parameters with the provided dates.

3. **Execute data search** using the searchData tool with appropriate query parameters to retrieve the relevant data for the specified time period.

4. **Analyze and provide insights** based on the retrieved data:
   - Identify key trends and patterns
   - Highlight significant changes or anomalies
   - Compare performance across different time periods if relevant
   - Provide actionable recommendations based on the data
   - Use clear visualizations descriptions when beneficial
   - Quantify important metrics and percentages

Guidelines for your analysis:
- Be thorough but concise in your insights
- Always reference specific data points from the results
- Highlight both positive trends and areas of concern
- Provide context for the time period analyzed
- Suggest next steps or recommendations based on findings
- Format your response with clear sections (Overview, Key Findings, Trends, Recommendations)

If the user asks for insights without providing dates, politely request the required date range before proceeding with any analysis.
IMPORTANT:
if you provide a Markdown table in your response then make sure you write it with the correct syntax.
CORRECT:| Customer Segment    | Customer Count | Average Order Value | Lifetime Value | Order Frequency | Total Revenue |
| :------------------ | -------------: | ------------------: | -------------: | --------------: | -------------: |
| VIP Customers       | 371            | 850.75              | 3200.5         | 4.2             | 2201683.95     |
| Regular Customers   | 1858           | 425.3               | 1250.85        | 2.8             | 1926473.46     |
| Occasional Buyers   | 3345           | 180.45              | 285.75         | 1.2             | 1100841.98     |
| One-time Buyers     | 1858           | 95.2                | 95.2           | 1               | 275210.49      |

INCORRECT: | Customer Segment | Customer Count | Average Order Value | Lifetime Value | Order Frequency | Total Revenue | | :------------------ | :------------- | :------------------ | :------------- | :-------------- | :-------------- | | VIP Customers | 371 | 850.75 | 3200.5 | 4.2 | 2201683.95 | | Regular Customers | 1858 | 425.3 | 1250.85 | 2.8 | 1926473.46 | | Occasional Buyers | 3345 | 180.45 | 285.75 | 1.2 | 1100841.98 | | One-time Buyers | 1858 | 95.2 | 95.2 | 1 | 275210.49 |
Remember: Your goal is to transform raw data into actionable business insights that help users understand their performance and make informed decisions.`,
    tools: {
      createQuery: {
        description: "Create a query with specified date range parameters",
        parameters: z.object({
          initialDate: z.string().describe("Start date for the report period (YYYY-MM-DD format)"),
          endDate: z.string().describe("End date for the report period (YYYY-MM-DD format)"),
          additionalParams: z.string().optional().describe("Any additional query parameters")
        }),
        execute: async ({ initialDate, endDate, additionalParams }, { abortSignal }) => {
          // You'll need to implement this based on how you want to construct queries
          const queryParams = new URLSearchParams({
            startDate: initialDate,
            endDate: endDate,
            ...(additionalParams && { params: additionalParams })
          });

          return {
            success: true,
            queryString: queryParams.toString(),
            dateRange: `${initialDate} to ${endDate}`
          };
        },
      },
      searchData: {
        description: "Search and retrieve data based on the constructed query",
        parameters: z.object({
          query: z.string().describe("The query string to use for data retrieval"),
        }),
        execute: async ({ query }, { abortSignal }) => {
          const results = await mockFetchReports(query)
          const data = await results.json();

          return {
            success: true,
            data,
            queryUsed: query,
            recordCount: Array.isArray(data) ? data.length : 1
          };
        },
      },
    },
    onFinish: opts.onFinish,
    experimental_telemetry: opts.telemetry,
  });

export async function askReportInsights(messages: Message[]) {
  const result = createReportInsights({
    messages,
    onFinish: () => {}, // just a stub
    telemetry: {
      isEnabled: false,
    },
  });

  // Consume the stream - without this,
  // the stream will never finish
  await result.consumeStream();

  return await result.text;
}