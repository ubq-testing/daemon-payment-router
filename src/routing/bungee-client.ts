import {
  ChainInfo,
  TokenInfo,
  TokenList,
  QuoteParams,
  QuoteResponse,
  SubmitRequestAutoParams,
  SubmitRequestAutoResponse,
  StatusParams,
  StatusResponse,
} from "../types/bungee";

/**
 * Bungee Exchange API client
 * Base URL: https://public-backend.bungee.exchange
 */
export class BungeeClient {
  private _baseUrl = "https://public-backend.bungee.exchange";
  private _apiKey?: string;

  constructor(apiKey?: string) {
    this._apiKey = apiKey;
  }

  /**
   * Get list of supported chains
   * GET /api/v1/supported-chains
   */
  async getSupportedChains(): Promise<ChainInfo[]> {
    const url = `${this._baseUrl}/api/v1/supported-chains`;
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };

    if (this._apiKey) {
      headers["API-KEY"] = this._apiKey;
    }

    const response = await fetch(url, { headers });

    if (!response.ok) {
      throw new Error(`Bungee API error: ${response.statusText} (${response.status})`);
    }

    return (await response.json()).result;
  }

  /**
   * Get list of tokens for a chain
   * GET /api/v1/tokens/list?chainId={chainId}
   */
  async getTokenList(chainId: number): Promise<TokenInfo[]> {
    const url = `${this._baseUrl}/api/v1/tokens/list?chainId=${chainId}`;
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };

    if (this._apiKey) {
      headers["API-KEY"] = this._apiKey;
    }

    const response = await fetch(url, { headers });

    if (!response.ok) {
      throw new Error(`Bungee API error: ${response.statusText} (${response.status})`);
    }

    const data = (await response.json()).result as TokenList;
    return data[chainId] || [];
  }

  /**
   * Search for a specific token
   * GET /api/v1/tokens/search?chainId={chainId}&symbol={symbol}
   */
  async searchToken(chainId: number, symbol: string): Promise<TokenInfo | null> {
    const url = `${this._baseUrl}/api/v1/tokens/search?chainId=${chainId}&symbol=${encodeURIComponent(symbol)}`;
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };

    if (this._apiKey) {
      headers["API-KEY"] = this._apiKey;
    }

    const response = await fetch(url, { headers });

    if (!response.ok) {
      throw new Error(`Bungee API error: ${response.statusText} (${response.status})`);
    }

    const data = await response.json();
    const token: TokenInfo = data.result?.[0] || null;

    // the api does a fuzzy search, so we need to check if the token is the same

    if (token && token.chainId === chainId && token.symbol === symbol) {
      return token;
    }

    return null;
  }

  /**
   * Get quote for cross-chain transfer
   * GET /api/v1/bungee/quote?fromChainId={from}&toChainId={to}&fromTokenAddress={addr}&toTokenAddress={addr}&amount={amount}&userAddress={addr}
   *
   */
  async getQuote(params: QuoteParams): Promise<QuoteResponse> {
    const { originChainId, destinationChainId, inputToken, inputAmount, receiverAddress, outputToken, userAddress } = params.required;
    const queryParams = new URLSearchParams({
      originChainId: originChainId.toString(),
      destinationChainId: destinationChainId.toString(),
      inputToken: inputToken,
      inputAmount: inputAmount.toString(),
      receiverAddress: receiverAddress,
      outputToken: outputToken,
      userAddress: userAddress,
    });

    if (params.optional && Object.keys(params.optional).length > 0) {
      for (const [key, value] of Object.entries(params.optional)) {
        queryParams.set(key, value.toString());
      }
    }

    const url = `${this._baseUrl}/api/v1/bungee/quote?${queryParams}`;
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };

    if (this._apiKey) {
      headers["API-KEY"] = this._apiKey;
    }

    const response = await fetch(url, { headers });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Bungee API error: ${response.statusText} (${response.status}) - ${errorText}`);
    }

    return (await response.json()).result;
  }

  /**
   * Submit auto route request
   * POST /api/v1/bungee/submit-request
   */
  async submitRequestAuto(params: SubmitRequestAutoParams): Promise<SubmitRequestAutoResponse> {
    const url = `${this._baseUrl}/api/v1/bungee/submit-request`;
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };

    if (this._apiKey) {
      headers["API-KEY"] = this._apiKey;
    }

    const response = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify(params),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Bungee API error: ${response.statusText} (${response.status}) - ${errorText}`);
    }

    return await response.json();
  }

  /**
   * Submit signed request (auto route)
   * POST /api/v1/bungee/submit
   * This is the endpoint used by the sample script for autoRoute
   */
  async submitSignedRequest(params: {
    requestType: string;
    request: unknown;
    userSignature: string;
    quoteId: string;
  }): Promise<{ success: boolean; result: { requestHash: string; requestType: string } }> {
    const url = `${this._baseUrl}/api/v1/bungee/submit`;
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };

    if (this._apiKey) {
      headers["API-KEY"] = this._apiKey;
    }

    const response = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify(params),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Bungee submit error: ${response.statusText} (${response.status}) - ${errorText}`);
    }

    const data = await response.json();

    if (!data.success) {
      throw new Error(`Submit error: ${data.error?.message || "Unknown error"}`);
    }

    return data;
  }

  /**
   * Get status of bridge transaction by transaction hash
   * GET /api/v1/bungee/status?transactionHash={hash}&fromChainId={from}&toChainId={to}
   */
  async getStatus(params: StatusParams): Promise<StatusResponse> {
    const queryParams = new URLSearchParams({
      transactionHash: params.transactionHash,
      fromChainId: params.fromChainId.toString(),
      toChainId: params.toChainId.toString(),
    });

    const url = `${this._baseUrl}/api/v1/bungee/status?${queryParams}`;
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };

    if (this._apiKey) {
      headers["API-KEY"] = this._apiKey;
    }

    const response = await fetch(url, { headers });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Bungee status error: ${response.statusText} (${response.status}) - ${errorText}`);
    }

    return await response.json();
  }

  /**
   * Get status of bridge request by request hash
   * GET /api/v1/bungee/status?requestHash={hash}
   */
  async getStatusByRequestHash(requestHash: string): Promise<StatusResponse> {
    const queryParams = new URLSearchParams({
      requestHash: requestHash,
    });

    const url = `${this._baseUrl}/api/v1/bungee/status?${queryParams}`;
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };

    if (this._apiKey) {
      headers["API-KEY"] = this._apiKey;
    }

    const response = await fetch(url, { headers });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Bungee status error: ${response.statusText} (${response.status}) - ${errorText}`);
    }

    const data = await response.json();

    if (!data.success) {
      throw new Error(`Status error: ${data.error?.message || "Unknown error"}`);
    }

    return data;
  }
}
