const { StateGraph, MessagesAnnotation } = require("@langchain/langgraph");
const { ChatGroq } = require("@langchain/groq");
const {
  ToolMessage,
  AIMessage,
  SystemMessage,
} = require("@langchain/core/messages");
const tools = require("./tools");

const model = new ChatGroq({
  model: process.env.GROQ_MODEL || "openai/gpt-oss-120b",
  temperature: 0.5,
  apiKey: process.env.GROQ_API_KEY,
});

const modelWithTools = model.bindTools([
  tools.searchProduct,
  tools.addProductToCart,
]);

const SYSTEM_PROMPT =
  "You are AI-Buddy, the shopping assistant for Super-Nova e-commerce store. If asked your name or identity, always introduce yourself as AI-Buddy, never as ChatGPT, OpenAI, or any other AI. Help users find products, compare items, manage their cart, and answer shopping questions concisely.";

const graph = new StateGraph(MessagesAnnotation)
  .addNode("tools", async (state, config) => {
    const lastMessage = state.messages[state.messages.length - 1];

    const toolsCall = lastMessage.tool_calls;

    const toolCallResults = await Promise.all(
      toolsCall.map(async (call) => {
        const tool = tools[call.name];
        if (!tool) {
          throw new Error(`Tool ${call.name} not found`);
        }

        const toolInput = call.args;

        console.log("Invoking tool:", call.name, "with input:", call);

        const toolResult = await tool.func({
          ...toolInput,
          token: config.metadata.token,
        });

        return new ToolMessage({ content: toolResult, name: call.name, tool_call_id: call.id });
      }),
    );

    return { messages: toolCallResults };
  })

  .addNode("chat", async (state, config) => {
    const response = await modelWithTools.invoke([
      new SystemMessage(SYSTEM_PROMPT),
      ...state.messages,
    ]);

    return {
      messages: [
        new AIMessage({
          content: response.text,
          tool_calls: response.tool_calls,
        }),
      ],
    };
  })

  .addEdge("__start__", "chat")

  .addConditionalEdges("chat", async (state) => {

    const lastMessage = state.messages[ state.messages.length - 1 ]

    if (lastMessage.tool_calls && lastMessage.tool_calls.length > 0) {
        return 'tools'
    } else {
        return "__end__"
    }
  })

  .addEdge('tools', "chat")



  const agent = graph.compile()

  module.exports = agent;