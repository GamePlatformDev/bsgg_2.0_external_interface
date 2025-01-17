import { BetswapComponent } from '@bsgg/components/betswap';
import { RpcCommand, RpcComponent } from '@bsgg/components/common/rpc';
import axios, { AxiosInstance } from 'axios';
import OpenAI from 'openai';

import { languagesMap, requestTranslationText } from './translations.constants';

export class TranslationsComponent {
  private readonly betswap: BetswapComponent;
  private readonly rpc: RpcComponent;
  private readonly chatGPTApi: AxiosInstance;
  private readonly chatGPTApiKey: string;
  private readonly chatGPTApiUrl: string;
  private readonly openai;

  config: unknown;

  constructor(rpc: RpcComponent, betswap: BetswapComponent, config) {
    this.config = config;
    this.betswap = betswap;
    this.rpc = rpc;
    this.chatGPTApi = axios.create({ baseURL: config.chatGPTApiUrl });
    this.chatGPTApiKey = config.chatGPTApiKey;
    this.chatGPTApiUrl = config.chatGPTApiUrl;
    this.openai = new OpenAI({
      apiKey: config.chatGPTApiKey,
    });
  }

  async init() {
    this.rpc.registerHandler(RpcCommand.GenerateTranslationsUsingChatGPT, async (data) => {
      const translations = await this.translateText(data);
      return { translations };
    });
  }

  async translateText(data) {
    const formData = data?.data;
    const { translation, phrase, keyword } = formData;
    const textToTranslate = `\n${JSON.stringify({ [keyword || phrase.keyword]: translation })}\n}`;
    try {
      const response = await this.chatGPTApi.post(
        '/v1/chat/completions',
        {
          model: 'gpt-4o',
          messages: [
            {
              role: 'system',
              content: `You are a helpful assistant that translates text.`,
            },
            {
              role: 'user',
              content: requestTranslationText + textToTranslate,
            },
          ],
          max_tokens: 5000,
        },
        {
          headers: {
            Authorization: `Bearer ${this.chatGPTApiKey}`,
            'Content-Type': 'application/json',
          },
        },
      );

      const translationResponse = response.data.choices[0].message.content.trim();
      const translationsJSON = this.parseText(translationResponse);

      return translationsJSON.map((t, i) => ({
        languageCode: languagesMap[i],
        translation: Object.entries(t)[0][1],
      }));
    } catch (error) {
      console.error(
        `Error translating phrase "${phrase.keyword}" text "${translation}":`,
        (error as Error).message,
      );
      console.error(error);
      return null;
    }
  }

  parseText(text) {
    const regex = /{([^{}]*?(?:{{.*?}})?[^{}]*?)}/g;
    const match = text.match(regex);
    return match?.map((t) => JSON.parse(t));
  }
}
