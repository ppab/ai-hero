
import { evalite } from "evalite";
import { devData } from "./dev.data.ts";
import { ciData } from "./ci.data.ts";
import { regressionData } from "./regresion.data.ts";

import { env } from "~/env";
import { askDeepSearch } from "~/deep-search.ts";
import { Factuality } from "~/factuality-scorer.ts";
import type { Message } from "ai";
import { AnswerRelevancy } from "~/answer-relevancy-scorer.ts";

evalite("Arsenal", {
  data: () => {
    let data = [...devData];
    // If CI, add the CI data
    if (env.EVAL_DATASET === "ci") {
      data = [...data, ...ciData];
    } else if (env.EVAL_DATASET === "regression") {
      data = [...data, ...ciData, ...regressionData];
    }

    return data;
  },
  task: async (input) => {
    const messages: Message[] = [
      {
        id: "1",
        role: "user",
        content: input,
      },
    ];
    return askDeepSearch(messages);
  },
  scorers: [
    {
      name: "Contains Links",
      description: "Checks if the output contains any markdown links.",
      scorer: ({ output }) => {
        // Regular expression to match markdown links [text](url)
        const markdownLinkRegex = /\[([^\]]+)\]\(([^)]+)\)/;
        const containsLinks = markdownLinkRegex.test(output);
        return containsLinks ? 1 : 0;
      },
    },
    Factuality,
    AnswerRelevancy
  ],
});